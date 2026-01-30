import * as lambda from "aws-cdk-lib/aws-lambda";
import * as eventSources from 'aws-cdk-lib/aws-lambda-event-sources';
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";

export class SqsLambdaStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const queue = new sqs.Queue(this, "CampaignQueue", {
      visibilityTimeout: cdk.Duration.seconds(30),
    });

    const consumerLambda = new NodejsFunction(this, "lambda", {
      entry: "lambda/index.ts",
      handler: "handler",
      runtime: lambda.Runtime.NODEJS_22_X,
      bundling: {
        externalModules: [],
        nodeModules: [
          "@aws-lambda-powertools/logger",
          "@aws-lambda-powertools/tracer",
          "@aws-lambda-powertools/batch"
        ]
      }
    });

    consumerLambda.addEventSource(
      new eventSources.SqsEventSource(queue, {
        batchSize: 10,
        reportBatchItemFailures: true,
      })
    )
  }
}
