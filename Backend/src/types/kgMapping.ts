// kgMapping.ts

/**
 * Maps standard Schema.org Knowledge Graph types to our internal Taxonomy Primitives.
 * This guarantees that when Google knows exactly what an entity is, our Local Model
 * is given the exact menu of subcategories to choose from without any guesswork.
 */
export const KG_TO_PRIMITIVE_MAP: Record<string, string[]> = {
  // ==========================================
  // ==========================================
  // 1. PLACES (Geographical, Tourism, Venues)
  // Maps to: 1A, 1B, 1C, 1D, 1E, 1F
  // ==========================================
  Place: ["PLACE"],
  TouristAttraction: ["PLACE"],
  City: ["PLACE"],
  Country: ["PLACE"],
  AdministrativeArea: ["PLACE"],
  State: ["PLACE"],
  Continent: ["PLACE"],
  BodyOfWater: ["PLACE"],
  Mountain: ["PLACE"],
  Airport: ["PLACE"],
  CivicStructure: ["PLACE"],
  Landform: ["PLACE"],
  Park: ["PLACE"],
  Museum: ["PLACE"],
  Hospital: ["PLACE", "BRAND"], // A specific hospital is a venue (Place) or business entity (Brand), NOT the academic Field of medicine.
  LocalBusiness: ["PLACE", "BRAND"],

  // ==========================================
  // 2. BRANDS & CORPORATIONS (Business Entities)
  // Maps to: 2A, 2C, 2D, 2E, 2H, 2I, 2J, 2K, 2L, 2M, 2N, 2O
  // ==========================================
  Brand: ["BRAND"],
  Corporation: ["BRAND"],
  Airline: ["BRAND"],
  FoodEstablishment: ["BRAND", "PLACE"],
  Product: ["TECHNOLOGY", "ASSETS", "BRAND"],
  ProductModel: ["TECHNOLOGY", "ASSETS", "BRAND"],
  Vehicle: ["BRAND"],
  Organization: ["BRAND", "FIELD"],
  RadioStation: ["BRAND"],
  TelevisionStation: ["BRAND"],
  SportsTeam: ["BRAND"], // A sports franchise is a Brand (2E). It is NOT an Event.
  SportsOrganization: ["BRAND"],

  // ==========================================
  // 3. MEDIA (Entertainment, Art, Publications)
  // Maps to: 3A, 3B, 3C, 3D, 3E
  // ==========================================
  Movie: ["MEDIA"],
  TVSeries: ["MEDIA"],
  TVEpisode: ["MEDIA"],
  Book: ["MEDIA"],
  AudioObject: ["MEDIA"],
  VideoObject: ["MEDIA"],
  MusicAlbum: ["MEDIA"],
  MusicPlaylist: ["MEDIA"],
  MusicRecording: ["MEDIA"],
  MusicRelease: ["MEDIA"],
  MusicComposition: ["MEDIA"],
  Periodical: ["MEDIA"],
  Article: ["MEDIA"],
  CreativeWork: ["MEDIA"],

  // ==========================================
  // 4. ASSETS (Finance, Crypto, Trading)
  // Maps to: 4A, 4B, 4C, 4D, 4F
  // ==========================================
  Currency: ["ASSETS"],
  Cryptocurrency: ["ASSETS"],
  FinancialProduct: ["ASSETS"],
  InvestmentOrDeposit: ["ASSETS"],

  // ==========================================
  // 5. MATTER (Science, Physics, Biology)
  // Maps to: 5A, 5B, 5C, 5D, 5E
  // ==========================================
  ChemicalSubstance: ["MATTER"],
  Drug: ["MATTER"],
  MedicalCondition: ["MATTER"],
  Disease: ["MATTER"],
  Anatomy: ["MATTER"],
  Planet: ["MATTER"],
  AstronomicalObject: ["MATTER"],
  Taxon: ["MATTER"],

  // ==========================================
  // 6. EVENTS (Sports, Festivals, Concerts)
  // Maps to: 6A, 6B, 6C, 6D, 6E
  // ==========================================
  Event: ["EVENT"],
  SportsEvent: ["EVENT"],
  MusicEvent: ["EVENT"],
  Festival: ["EVENT"],
  ComedyEvent: ["EVENT"],
  DanceEvent: ["EVENT"],
  TheaterEvent: ["EVENT"],

  // ==========================================
  // 9. PERSONA (People, Public Figures)
  // Maps to: 9A, 9B, 9C, 9F, 9G, 9H, 9I, 9J, 9K, 9N, 9O, 9P, 9Q, 9R
  // ==========================================
  Person: ["PERSONA"],
  Athlete: ["PERSONA"],
  Author: ["PERSONA"],
  Director: ["PERSONA"],
  Actor: ["PERSONA"],
  MusicGroup: ["PERSONA", "BRAND"], // A Band (Persona 9G / Brand 2J)

  // ==========================================
  // 12. FIELD (Academia, Government, Research)
  // Maps to: 12A, 12B, 12C, 12D, 12E, 12F, 12G, 12H, 12I, 12J, 12K, 12L
  // ==========================================
  CollegeOrUniversity: ["FIELD"],
  School: ["FIELD"],
  EducationalOrganization: ["FIELD"],
  GovernmentOrganization: ["FIELD"],
  NGO: ["FIELD"],

  // ==========================================
  // 13. TECHNOLOGY (Software, Apps, Hardware)
  // Maps to: 13A, 13B, 13C, 13D, 13E, 13F, 13G, 13H, 13I
  // Note: Consumer apps and games DO NOT go here. This is for engineering/code.
  // ==========================================
  ComputerLanguage: ["TECHNOLOGY"],
  TechArticle: ["TECHNOLOGY"],
  SoftwareSourceCode: ["TECHNOLOGY"],
  Dataset: ["TECHNOLOGY"], // Data pipelines/Infrastructure (13D)

  // (Consumer Digital Products & Software Platforms)
  SoftwareApplication: ["TECHNOLOGY", "BRAND"],
  MobileApplication: ["TECHNOLOGY", "BRAND"], 
  VideoGame: ["MEDIA"],
};

