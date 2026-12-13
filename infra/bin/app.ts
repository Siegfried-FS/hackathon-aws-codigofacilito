import * as cdk from 'aws-cdk-lib';
import { ArcadeStack } from '../lib/arcade-stack.js';

const app = new cdk.App();
const ctx = (k: string) => app.node.tryGetContext(k) as string | undefined;

new ArcadeStack(app, 'ArcadeCloud', {
  // us-east-1: required for CloudFront certificates and where Polly/Bedrock models are used by default
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: ctx('region') ?? process.env.CDK_DEFAULT_REGION ?? 'us-east-1' },
  description: 'Arcade Cloud - multiplayer themeable games on serverless AWS (Codigo Facilito hackathon)',
  alertEmail: ctx('alertEmail'),
  budgetUsd: Number(ctx('budgetUsd') ?? 10),
  githubRepo: ctx('githubRepo'),
  githubBranch: ctx('githubBranch') ?? 'main',
  githubTokenSecret: ctx('githubTokenSecret'),
  keepData: ctx('keepData') === 'true',
});
