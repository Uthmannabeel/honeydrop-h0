import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import type { Trip, Tripwire } from "./types";
import type { HoneydropStore } from "./store";

const TABLE = process.env.DYNAMODB_TABLE ?? "honeydrop";

interface TripwireItem extends Tripwire {
  pk: string;
  sk: string;
  gsi3pk: string;
  gsi3sk: string;
}

interface TripItem extends Trip {
  pk: string;
  sk: string;
}

/**
 * DynamoDB-backed store. Single table:
 *   Tripwire META : pk=TW#<id>, sk=META   (+ GSI3 gsi3pk=ALL for the recent list)
 *   Trip event    : pk=TW#<id>, sk=EVT#<at>#<rand>
 *
 * recordTrip bumps an atomic counter on the META item under a
 * `attribute_exists` condition, so a hit on a bogus id is ignored instead of
 * creating a phantom tripwire.
 */
export class DynamoStore implements HoneydropStore {
  private readonly doc: DynamoDBDocumentClient;

  constructor() {
    const client = new DynamoDBClient({});
    this.doc = DynamoDBDocumentClient.from(client, {
      marshallOptions: { removeUndefinedValues: true },
    });
  }

  async createTripwire(tripwire: Tripwire): Promise<void> {
    const item: TripwireItem = {
      ...tripwire,
      pk: `TW#${tripwire.id}`,
      sk: "META",
      gsi3pk: "ALL",
      gsi3sk: tripwire.createdAt,
    };
    await this.doc.send(new PutCommand({ TableName: TABLE, Item: item }));
  }

  async getTripwire(id: string): Promise<Tripwire | null> {
    const res = await this.doc.send(
      new GetCommand({ TableName: TABLE, Key: { pk: `TW#${id}`, sk: "META" } }),
    );
    return res.Item ? toTripwire(res.Item as TripwireItem) : null;
  }

  async listTripwires(limit: number): Promise<Tripwire[]> {
    const res = await this.doc.send(
      new QueryCommand({
        TableName: TABLE,
        IndexName: "GSI3",
        KeyConditionExpression: "gsi3pk = :pk",
        ExpressionAttributeValues: { ":pk": "ALL" },
        ScanIndexForward: false,
        Limit: limit,
      }),
    );
    return (res.Items ?? []).map((i) => toTripwire(i as TripwireItem));
  }

  async recordTrip(trip: Trip): Promise<Tripwire | null> {
    let updated;
    try {
      updated = await this.doc.send(
        new UpdateCommand({
          TableName: TABLE,
          Key: { pk: `TW#${trip.tripwireId}`, sk: "META" },
          ConditionExpression: "attribute_exists(pk)",
          UpdateExpression: "ADD hits :one SET lastSeenAt = :at",
          ExpressionAttributeValues: { ":one": 1, ":at": trip.at },
          ReturnValues: "ALL_NEW",
        }),
      );
    } catch (error: unknown) {
      // Unknown / deleted tripwire → ignore the hit.
      if (isConditionalCheckFailed(error)) return null;
      throw error;
    }

    const event: TripItem = {
      ...trip,
      pk: `TW#${trip.tripwireId}`,
      sk: `EVT#${trip.at}#${randomSuffix()}`,
    };
    await this.doc.send(new PutCommand({ TableName: TABLE, Item: event }));

    return updated.Attributes ? toTripwire(updated.Attributes as TripwireItem) : null;
  }

  async listTrips(tripwireId: string, limit: number): Promise<Trip[]> {
    const res = await this.doc.send(
      new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: "pk = :pk AND begins_with(sk, :evt)",
        ExpressionAttributeValues: { ":pk": `TW#${tripwireId}`, ":evt": "EVT#" },
        ScanIndexForward: false,
        Limit: limit,
      }),
    );
    return (res.Items ?? []).map((i) => toTrip(i as TripItem));
  }
}

function toTripwire(item: TripwireItem): Tripwire {
  return {
    id: item.id,
    label: item.label,
    kind: item.kind,
    note: item.note,
    createdAt: item.createdAt,
    hits: item.hits ?? 0,
    lastSeenAt: item.lastSeenAt,
  };
}

function toTrip(item: TripItem): Trip {
  return {
    tripwireId: item.tripwireId,
    at: item.at,
    ip: item.ip,
    ua: item.ua,
    referer: item.referer,
  };
}

function isConditionalCheckFailed(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name: string }).name === "ConditionalCheckFailedException"
  );
}

function randomSuffix(): string {
  // Disambiguates events that share a millisecond. Not security-sensitive.
  return Math.floor(Math.random() * 1e6).toString(36);
}
