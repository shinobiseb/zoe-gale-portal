import rawKnowledgeBase from "@/data/knowledge_base.json";
import { AgentKnowledgeBaseSchema } from "@/lib/schemas/lead";

export const knowledgeBase = AgentKnowledgeBaseSchema.parse(rawKnowledgeBase);
export function getListingById(id?: string) {
  if (!id) return undefined;
  return knowledgeBase.listings.find((listing) => listing.id === id);
}
