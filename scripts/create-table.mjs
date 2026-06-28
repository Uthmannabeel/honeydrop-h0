// Creates the Honeydrop DynamoDB table.
// Usage:  node scripts/create-table.mjs
// Requires AWS credentials in the environment and (optionally) DYNAMODB_TABLE / AWS_REGION.

import {
  CreateTableCommand,
  DynamoDBClient,
  DescribeTableCommand,
} from "@aws-sdk/client-dynamodb";

const TableName = process.env.DYNAMODB_TABLE ?? "honeydrop";
const client = new DynamoDBClient({});

async function main() {
  try {
    await client.send(new DescribeTableCommand({ TableName }));
    console.log(`Table "${TableName}" already exists — nothing to do.`);
    return;
  } catch {
    // not found -> create
  }

  await client.send(
    new CreateTableCommand({
      TableName,
      BillingMode: "PAY_PER_REQUEST",
      AttributeDefinitions: [
        { AttributeName: "pk", AttributeType: "S" },
        { AttributeName: "sk", AttributeType: "S" },
        { AttributeName: "gsi3pk", AttributeType: "S" },
        { AttributeName: "gsi3sk", AttributeType: "S" },
      ],
      KeySchema: [
        { AttributeName: "pk", KeyType: "HASH" },
        { AttributeName: "sk", KeyType: "RANGE" },
      ],
      GlobalSecondaryIndexes: [
        {
          IndexName: "GSI3",
          KeySchema: [
            { AttributeName: "gsi3pk", KeyType: "HASH" },
            { AttributeName: "gsi3sk", KeyType: "RANGE" },
          ],
          Projection: { ProjectionType: "ALL" },
        },
      ],
    }),
  );

  console.log(`Created table "${TableName}" (PAY_PER_REQUEST) with GSI3 (recent index).`);
}

main().catch((err) => {
  console.error("Failed to create table:", err);
  process.exit(1);
});
