import {
  BatchProcessor,
  EventType,
  processPartialResponse,
} from "@aws-lambda-powertools/batch";
import { Logger } from "@aws-lambda-powertools/logger";
import { Tracer } from "@aws-lambda-powertools/tracer";
import { Context, SQSEvent, SQSRecord } from "aws-lambda";

const logger = new Logger({ serviceName: "sqs-consumer" });
const tracer = new Tracer({ serviceName: "sqs-consumer" });

const processor = new BatchProcessor(EventType.SQS);

const recordHandler = async (record: SQSRecord) => {
  try {
    // Attempt to parse the body
    const payload = JSON.parse(record.body);
    logger.info("Processing record", { payload });

    if (!payload.id) {
        // If it's valid JSON but missing our required field
        throw new Error("Missing ID in payload");
    }
    
    // Your logic here...
  } catch (error) {
    if (error instanceof SyntaxError) {
      // This handles the "tesing 1" case
      logger.error("Message body is not valid JSON", { body: record.body });
      
      /* DECISION POINT: 
         If you throw an error here, SQS will retry this "poison" message forever.
         If you want to just discard bad data, simply "return" instead of "throw".
      */
      throw new Error(`Permanent failure: Invalid JSON format - ${error.message}`);
    }
    throw error; // Re-throw other unexpected errors
  }
};

export const handler = async (event: SQSEvent, context: Context) => {
  logger.addContext(context);
  tracer.putAnnotation("batchSize", event.Records.length);

  return processPartialResponse(event, recordHandler, processor, {
    context,
  });
};
