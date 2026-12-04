import axios from "axios";
import { env } from "../config/env";

export class SearchService {
  async search(query: string) {
    try {
      const response = await axios.post(
        "https://google.serper.dev/search",
        {
          q: query,
        },
        {
          headers: {
            "X-API-KEY": env.serperApiKey,
            "Content-Type": "application/json",
          },
          timeout: 15000,
        },
      );

      return response.data;
    } catch (error) {
      const reason = axios.isAxiosError(error)
        ? `${error.code ?? "ERR"} ${error.message}`
        : String(error);
      console.warn(`[searchService] search failed: ${reason}`);
      throw new Error(reason);
    }
  }
}
