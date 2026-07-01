"use server";

import { db } from "@/db";
import { calculations } from "@/db/schema";
import { desc, eq, notInArray, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";

export async function saveCalculation(data: {
  entityName: string;
  calcType: string;
  currency?: string;
  inputs: any;
  results: any;
}) {
  const { userId } = await auth();
  const uid = userId || "anonymous";
  console.log("Saving calculation for user:", uid);

  await db.insert(calculations).values({
    userId: uid,
    entityName: data.entityName,
    calcType: data.calcType,
    currency: data.currency,
    inputs: data.inputs,
    results: data.results,
  });

  // Keep only the last 10 calculations for this user
  const latestCalcs = await db
    .select({ id: calculations.id })
    .from(calculations)
    .where(eq(calculations.userId, uid))
    .orderBy(desc(calculations.createdAt))
    .limit(10);

  if (latestCalcs.length === 10) {
    const idsToKeep = latestCalcs.map(c => c.id);
    await db.delete(calculations).where(
      and(
        eq(calculations.userId, uid),
        notInArray(calculations.id, idsToKeep)
      )
    );
  }

  revalidatePath("/");
}

export async function getCalculations() {
  const { userId } = await auth();
  const uid = userId || "anonymous";

  const data = await db
    .select()
    .from(calculations)
    .where(eq(calculations.userId, uid))
    .orderBy(desc(calculations.createdAt))
    .limit(10);
  return data;
}
