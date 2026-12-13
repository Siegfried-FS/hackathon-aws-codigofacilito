import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as nodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as apigwv2 from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import { HttpUserPoolAuthorizer } from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import * as budgets from 'aws-cdk-lib/aws-budgets';
import * as amplify from 'aws-cdk-lib/aws-amplify';

export interface ArcadeStackProps extends cdk.StackProps {
  alertEmail?: string;
  budgetUsd: number;
  githubRepo?: string; // owner/name
  githubBranch: string;
  githubTokenSecret?: string; // name of a Secrets Manager secret holding a GitHub token
  keepData: boolean;
}

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export class ArcadeStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: ArcadeStackProps) {
    super(scope, id, props);

    const removal = props.keepData ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY;
    const autoDelete = !props.keepData;

    // ---------- Data: DynamoDB (on-demand, TTL). Rooms, players and scoreboards share one table.
    const table = new dynamodb.TableV2(this, 'Table', {
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'sk', type: dynamodb.AttributeType.STRING },
      billing: dynamodb.Billing.onDemand(),
      timeToLiveAttribute: 'ttl',
      removalPolicy: removal,
    });

    // ---------- Storage: media (Polly narration cache)
    const mediaBucket = new s3.Bucket(this, 'MediaBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL, enforceSSL: true,
      removalPolicy: removal, autoDeleteObjects: autoDelete,
      lifecycleRules: [{ prefix: 'media/audio/', expiration: cdk.Duration.days(365) }],
    });

    // ---------- Identity: Cognito. Guests get a user automatically (no email needed).
    const preSignUp = new lambda.Function(this, 'PreSignUp', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      architecture: lambda.Architecture.ARM_64,
      code: lambda.Code.fromInline('exports.handler = async (e) => { e.response.autoConfirmUser = true; return e; };'),
      logGroup: new logs.LogGroup(this, 'PreSignUpLogs', { retention: logs.RetentionDays.ONE_WEEK, removalPolicy: cdk.RemovalPolicy.DESTROY }),
    });
    const userPool = new cognito.UserPool(this, 'UserPool', {
      selfSignUpEnabled: true,
      signInAliases: { username: true },
      passwordPolicy: { minLength: 12, requireLowercase: true, requireUppercase: true, requireDigits: true, requireSymbols: true },
      accountRecovery: cognito.AccountRecovery.NONE,
      lambdaTriggers: { preSignUp },
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    const userPoolClient = userPool.addClient('WebClient', {
      authFlows: { userPassword: true },
      generateSecret: false,
      accessTokenValidity: cdk.Duration.hours(1),
      idTokenValidity: cdk.Duration.hours(1),
      refreshTokenValidity: cdk.Duration.days(30),
      preventUserExistenceErrors: true,
    });

    // ---------- Compute: one Lambda with the game engine and narration
    const fn = new nodejs.NodejsFunction(this, 'Api', {
      entry: path.join(ROOT, 'backend/src/handler.ts'),
      handler: 'handler',
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 512,
      timeout: cdk.Duration.seconds(28),
      logGroup: new logs.LogGroup(this, 'ApiLogs', { retention: logs.RetentionDays.ONE_WEEK, removalPolicy: cdk.RemovalPolicy.DESTROY }),
      environment: {
        TABLE_NAME: table.tableName,
        MEDIA_BUCKET: mediaBucket.bucketName,
        NODE_OPTIONS: '--enable-source-maps',
      },
      bundling: {
        minify: true, sourceMap: true, target: 'node22',
        // themes are data: any folder under /themes ships with the function, no code changes needed
        commandHooks: {
          beforeBundling: () => [],
          beforeInstall: () => [],
          afterBundling: (inputDir: string, outputDir: string) => [`cp -r ${inputDir}/themes ${outputDir}/themes`],
        },
      },
    });
    table.grantReadWriteData(fn);
    mediaBucket.grantReadWrite(fn);
    fn.addToRolePolicy(new iam.PolicyStatement({ actions: ['polly:SynthesizeSpeech'], resources: ['*'] }));
    // Bedrock is NOT used at runtime: themes are generated offline with `npm run generate:theme`.

    // ---------- API: HTTP API with Cognito JWT authorizer. Themes are public.
    // The web app lives on the Amplify domain, so the API allows cross-origin calls.
    // Auth uses a bearer token (no cookies), which makes a wildcard origin safe here.
    const httpApi = new apigwv2.HttpApi(this, 'HttpApi', {
      apiName: `${id}-api`,
      corsPreflight: {
        allowOrigins: ['*'],
        allowMethods: [apigwv2.CorsHttpMethod.GET, apigwv2.CorsHttpMethod.POST, apigwv2.CorsHttpMethod.OPTIONS],
        allowHeaders: ['authorization', 'content-type'],
        maxAge: cdk.Duration.hours(1),
      },
    });
    const integration = new HttpLambdaIntegration('LambdaIntegration', fn);
    const authorizer = new HttpUserPoolAuthorizer('Cognito', userPool, { userPoolClients: [userPoolClient] });
    httpApi.addRoutes({ path: '/api/themes', methods: [apigwv2.HttpMethod.GET], integration });
    httpApi.addRoutes({ path: '/api/themes/{id}', methods: [apigwv2.HttpMethod.GET], integration });
        httpApi.addRoutes({ path: '/api/rooms', methods: [apigwv2.HttpMethod.POST], integration, authorizer });
    httpApi.addRoutes({ path: '/api/rooms/{code}', methods: [apigwv2.HttpMethod.GET], integration, authorizer });
    httpApi.addRoutes({ path: '/api/rooms/{code}/{op}', methods: [apigwv2.HttpMethod.POST], integration, authorizer });
    httpApi.addRoutes({ path: '/api/narrate', methods: [apigwv2.HttpMethod.POST], integration, authorizer });
    // FinOps guard: cap request rate so a bug or abuse cannot run up the bill
    (httpApi.defaultStage!.node.defaultChild as apigwv2.CfnStage).defaultRouteSettings = {
      throttlingRateLimit: 100, throttlingBurstLimit: 200,
    };

    // ---------- CDN for media only (Polly narration cache). Bucket stays private (OAC).
    const mediaCdn = new cloudfront.Distribution(this, 'MediaCdn', {
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      comment: 'Arcade Cloud media (Polly narration cache)',
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(mediaBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        compress: true,
      },
    });
    const mediaBase = `https://${mediaCdn.distributionDomainName}`;

    // ---------- Web hosting: AWS Amplify connected to the GitHub repository (build on every push).
    // Needs a GitHub token stored in Secrets Manager (see README). Without it only the backend is deployed.
    let siteUrl = '(connect GitHub: see README)';
    if (props.githubRepo && props.githubTokenSecret) {
      const webApp = new amplify.CfnApp(this, 'WebApp', {
        name: 'hackathon-aws-codigofacilito',
        description: 'Arcade Cloud web app, built from GitHub',
        platform: 'WEB',
        repository: `https://github.com/${props.githubRepo}`,
        accessToken: cdk.SecretValue.secretsManager(props.githubTokenSecret).unsafeUnwrap(),
        environmentVariables: [
          { name: 'ARCADE_REGION', value: this.region },
          { name: 'ARCADE_CLIENT_ID', value: userPoolClient.userPoolClientId },
          { name: 'ARCADE_API_BASE', value: `${httpApi.apiEndpoint}/api` },
          { name: 'ARCADE_MEDIA_BASE', value: mediaBase },
        ],
      });
      const branch = new amplify.CfnBranch(this, 'MainBranch', {
        appId: webApp.attrAppId, branchName: props.githubBranch, stage: 'PRODUCTION', enableAutoBuild: true,
      });
      siteUrl = `https://${branch.branchName}.${webApp.attrDefaultDomain}`;
      new cdk.CfnOutput(this, 'AmplifyAppId', { value: webApp.attrAppId });
    }

    // ---------- FinOps: monthly budget with email alerts at 50/80/100%
    if (props.alertEmail) {
      new budgets.CfnBudget(this, 'MonthlyBudget', {
        budget: {
          budgetName: `${id}-monthly`,
          budgetType: 'COST',
          timeUnit: 'MONTHLY',
          budgetLimit: { amount: props.budgetUsd, unit: 'USD' },
        },
        notificationsWithSubscribers: [50, 80, 100].map((threshold) => ({
          notification: { notificationType: 'ACTUAL', comparisonOperator: 'GREATER_THAN', threshold, thresholdType: 'PERCENTAGE' },
          subscribers: [{ subscriptionType: 'EMAIL', address: props.alertEmail! }],
        })),
      });
    }

    new cdk.CfnOutput(this, 'SiteUrl', { value: siteUrl });
    new cdk.CfnOutput(this, 'ApiUrl', { value: `${httpApi.apiEndpoint}/api` });
    new cdk.CfnOutput(this, 'MediaUrl', { value: mediaBase });
    new cdk.CfnOutput(this, 'UserPoolClientId', { value: userPoolClient.userPoolClientId });
    new cdk.CfnOutput(this, 'UserPoolId', { value: userPool.userPoolId });
    new cdk.CfnOutput(this, 'TableName', { value: table.tableName });
  }
}
