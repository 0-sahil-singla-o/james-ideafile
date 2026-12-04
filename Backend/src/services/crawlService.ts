export class CrawlService {
  async crawl(query: string) {
    return {
      title: query,
      description: `${query} description`,
      content: `${query} content`,
    };
  }
}
