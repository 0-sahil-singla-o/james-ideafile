import axios from "axios";
import { env } from "../config/env";

export class KnowledgeGraphService {
  async search(query: string): Promise<any | null> {
    if (!env.googleKgApiKey) {
      return null;
    }

    try {
      const url = `https://kgsearch.googleapis.com/v1/entities:search?query=${encodeURIComponent(query)}&key=${env.googleKgApiKey}&limit=1`;
      const response = await axios.get(url, { timeout: 3500 });
      
      const itemList = response.data.itemListElement;
      if (itemList && itemList.length > 0) {
        return itemList[0].result;
      }
      return null;
    } catch (error: any) {
      const reason = axios.isAxiosError(error)
        ? `${error.code ?? "ERR"} ${error.message}`
        : String(error);
      console.warn(`[knowledgeGraphService] search failed: ${reason}`);
      throw new Error(reason);
    }
  }
}
