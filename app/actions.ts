"use server";

import { db } from "@/db";
import { calculations } from "@/db/schema";
import { desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function saveCalculation(data: {
  entityName: string;
  calcType: string;
  currency?: string;
  inputs: any;
  results: any;
}) {
  await db.insert(calculations).values({
    entityName: data.entityName,
    calcType: data.calcType,
    currency: data.currency,
    inputs: data.inputs,
    results: data.results,
  });
  revalidatePath("/");
}

export async function getCalculations() {
  const data = await db
    .select()
    .from(calculations)
    .orderBy(desc(calculations.createdAt))
    .limit(50);
  return data;
}
