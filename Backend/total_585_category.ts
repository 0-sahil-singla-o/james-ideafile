import "dotenv/config";
import { CategorizerService } from "./src/services/categorizerService";
import { embeddingService } from "./src/services/embeddingService";
import { connectDatabase } from "./src/config/database";
import { connectRedis, redisClient } from "./src/config/redis";
import { SUBCATEGORY_LOOKUP, Category } from "./src/types/category";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const testCases = [
  // Block 1 (1A): Cities, Towns & Destinations
  { query: "tokyo", expectedSubcategory: "1A" },
  { query: "paris", expectedSubcategory: "1A" },
  { query: "dubai", expectedSubcategory: "1A" },
  { query: "singapore", expectedSubcategory: "1A" },
  { query: "london", expectedSubcategory: "1A" },

  // Block 2 (1B): Natural Landscapes & Landmarks
  { query: "grand canyon", expectedSubcategory: "1B" },
  { query: "niagara falls", expectedSubcategory: "1B" },
  { query: "mount everest", expectedSubcategory: "1B" },
  { query: "sahara desert", expectedSubcategory: "1B" },
  { query: "amazon rainforest", expectedSubcategory: "1B" },

  // Block 3 (1C): Architecture & Interiors
  { query: "kitchen", expectedSubcategory: "1C" },
  { query: "apartment", expectedSubcategory: "1C" },
  { query: "skyscraper", expectedSubcategory: "1C" },
  { query: "corridor", expectedSubcategory: "1C" },
  { query: "lounge", expectedSubcategory: "1C" },

  // Block 4 (1D): Borders & Territories
  { query: "usa", expectedSubcategory: "1D" },
  { query: "france", expectedSubcategory: "1D" },
  { query: "japan", expectedSubcategory: "1D" },
  { query: "canada", expectedSubcategory: "1D" },
  { query: "mexico", expectedSubcategory: "1D" },

  // Block 5 (1E): Cosmos & Astronomy
  { query: "mars", expectedSubcategory: "1E" },
  { query: "jupiter", expectedSubcategory: "1E" },
  { query: "saturn", expectedSubcategory: "1E" },
  { query: "galaxy", expectedSubcategory: "1E" },
  { query: "supernova", expectedSubcategory: "1E" },

  // Block 6 (1F): Cultural & Civic Venues
  { query: "louvre", expectedSubcategory: "1F" },
  { query: "smithsonian", expectedSubcategory: "1F" },
  { query: "moma", expectedSubcategory: "1F" },
  { query: "sydney opera house", expectedSubcategory: "1F" },
  { query: "british museum", expectedSubcategory: "1F" },

  // Block 7 (2A): Fashion, Jewelry & Luxury Brands
  { query: "chanel", expectedSubcategory: "2A" },
  { query: "gucci", expectedSubcategory: "2A" },
  { query: "rolex", expectedSubcategory: "2A" },
  { query: "cartier", expectedSubcategory: "2A" },
  { query: "louis vuitton", expectedSubcategory: "2A" },

  // Block 8 (2C): Automotive & Transport
  { query: "toyota", expectedSubcategory: "2C" },
  { query: "bmw", expectedSubcategory: "2C" },
  { query: "tesla", expectedSubcategory: "2C" },
  { query: "ferrari", expectedSubcategory: "2C" },
  { query: "boeing", expectedSubcategory: "2C" },

  // Block 9 (2D): Corporate & Business
  { query: "berkshire hathaway", expectedSubcategory: "2D" },
  { query: "jpmorgan", expectedSubcategory: "2D" },
  { query: "walmart", expectedSubcategory: "2D" },
  { query: "general electric", expectedSubcategory: "2D" },
  { query: "ibm", expectedSubcategory: "2D" },

  // Block 10 (2E): Sports, Fitness & Athletic Brands
  { query: "nike", expectedSubcategory: "2E" },
  { query: "adidas", expectedSubcategory: "2E" },
  { query: "peloton", expectedSubcategory: "2E" },
  { query: "under armour", expectedSubcategory: "2E" },
  { query: "wwe", expectedSubcategory: "2E" },

  // Block 11 (2H): Travel
  { query: "marriott", expectedSubcategory: "2H" },
  { query: "delta", expectedSubcategory: "2H" },
  { query: "hilton", expectedSubcategory: "2H" },
  { query: "royal caribbean", expectedSubcategory: "2H" },
  { query: "airbnb", expectedSubcategory: "2H" },

  // Block 12 (2I): Food & Restaurants
  { query: "mcdonalds", expectedSubcategory: "2I" },
  { query: "starbucks", expectedSubcategory: "2I" },
  { query: "coca-cola", expectedSubcategory: "2I" },
  { query: "kraft", expectedSubcategory: "2I" },
  { query: "budweiser", expectedSubcategory: "2I" },

  // Block 13 (2J): Media & Broadcasting
  { query: "cnn", expectedSubcategory: "2J" },
  { query: "bbc", expectedSubcategory: "2J" },
  { query: "disney", expectedSubcategory: "2J" },
  { query: "netflix", expectedSubcategory: "2J" },
  { query: "ted", expectedSubcategory: "2J" },

  // Block 14 (2K): Technology, Electronics & Digital Platforms
  { query: "apple", expectedSubcategory: "2K" },
  { query: "samsung", expectedSubcategory: "2K" },
  { query: "google", expectedSubcategory: "2K" },
  { query: "meta", expectedSubcategory: "2K" },
  { query: "microsoft", expectedSubcategory: "2K" },

  // Block 15 (2L): Experiential & Entertainment Brands
  { query: "disney parks", expectedSubcategory: "2L" },
  { query: "universal studios", expectedSubcategory: "2L" },
  { query: "lego", expectedSubcategory: "2L" },
  { query: "hasbro", expectedSubcategory: "2L" },
  { query: "six flags", expectedSubcategory: "2L" },

  // Block 16 (2M): Beauty, Cosmetics & Personal Care Brands
  { query: "glossier", expectedSubcategory: "2M" },
  { query: "sephora", expectedSubcategory: "2M" },
  { query: "loreal", expectedSubcategory: "2M" },
  { query: "maybelline", expectedSubcategory: "2M" },
  { query: "dove", expectedSubcategory: "2M" },

  // Block 17 (2N): Home Goods & Housewares Brands
  { query: "ikea", expectedSubcategory: "2N" },
  { query: "williams sonoma", expectedSubcategory: "2N" },
  { query: "casper", expectedSubcategory: "2N" },
  { query: "yeti", expectedSubcategory: "2N" },
  { query: "kitchenaid", expectedSubcategory: "2N" },

  // Block 18 (2O): Baby, Kids & Parenting Brands
  { query: "pampers", expectedSubcategory: "2O" },
  { query: "fisher price", expectedSubcategory: "2O" },
  { query: "graco", expectedSubcategory: "2O" },
  { query: "huggies", expectedSubcategory: "2O" },
  { query: "gerber", expectedSubcategory: "2O" },

  // Block 19 (3A): Literary & Published Works
  { query: "harry potter", expectedSubcategory: "3A" },
  { query: "the new york times", expectedSubcategory: "3A" },
  { query: "marvel comics", expectedSubcategory: "3A" },
  { query: "penguin books", expectedSubcategory: "3A" },
  { query: "time magazine", expectedSubcategory: "3A" },

  // Block 20 (3B): Film & Television
  { query: "star wars", expectedSubcategory: "3B" },
  { query: "marvel cinematic universe", expectedSubcategory: "3B" },
  { query: "game of thrones", expectedSubcategory: "3B" },
  { query: "the office", expectedSubcategory: "3B" },
  { query: "breaking bad", expectedSubcategory: "3B" },

  // Block 21 (3C): Music
  { query: "thriller album", expectedSubcategory: "3C" },
  { query: "abbey road album", expectedSubcategory: "3C" },
  { query: "billboard hot 100", expectedSubcategory: "3C" },
  { query: "grammy award", expectedSubcategory: "3C" },
  { query: "atlantic records", expectedSubcategory: "3C" },

  // Block 22 (3E): Video Games & Interactive
  { query: "minecraft", expectedSubcategory: "3E" },
  { query: "fortnite", expectedSubcategory: "3E" },
  { query: "the legend of zelda", expectedSubcategory: "3E" },
  { query: "call of duty", expectedSubcategory: "3E" },
  { query: "pokemon", expectedSubcategory: "3E" },

  // Block 23 (3F): Digital & Emerging Media
  { query: "the joe rogan experience", expectedSubcategory: "3F" },
  { query: "mrbeast", expectedSubcategory: "3F" },
  { query: "serial podcast", expectedSubcategory: "3F" },
  { query: "hot ones", expectedSubcategory: "3F" },
  { query: "the daily podcast", expectedSubcategory: "3F" },

  // Block 24 (3G): Folklore, Myths & Urban Legends
  { query: "bigfoot", expectedSubcategory: "3G" },
  { query: "chupacabra", expectedSubcategory: "3G" },
  { query: "la llorona", expectedSubcategory: "3G" },
  { query: "kraken", expectedSubcategory: "3G" },
  { query: "slender man", expectedSubcategory: "3G" },

  // Block 25 (4A): Finance & Equities
  { query: "portfolio", expectedSubcategory: "4A" },
  { query: "equity", expectedSubcategory: "4A" },
  { query: "bond", expectedSubcategory: "4A" },
  { query: "currency", expectedSubcategory: "4A" },
  { query: "securities", expectedSubcategory: "4A" },

  // Block 26 (4B): Real Estate & Property
  { query: "property", expectedSubcategory: "4B" },
  { query: "acreage", expectedSubcategory: "4B" },
  { query: "landlord", expectedSubcategory: "4B" },
  { query: "residential", expectedSubcategory: "4B" },
  { query: "estate", expectedSubcategory: "4B" },

  // Block 27 (4C): Commodities & Physical Assets
  { query: "precious metals", expectedSubcategory: "4C" },
  { query: "crude oil reserves", expectedSubcategory: "4C" },
  { query: "industrial metals", expectedSubcategory: "4C" },
  { query: "natural resources", expectedSubcategory: "4C" },
  { query: "grain futures", expectedSubcategory: "4C" },

  // Block 28 (4D): Alternative & Digital Holdings
  { query: "cryptocurrency", expectedSubcategory: "4D" },
  { query: "blockchain assets", expectedSubcategory: "4D" },
  { query: "private equity", expectedSubcategory: "4D" },
  { query: "token holdings", expectedSubcategory: "4D" },
  { query: "digital wallet asset", expectedSubcategory: "4D" },

  // Block 29 (4E): Intellectual & Intangible Property
  { query: "patent rights", expectedSubcategory: "4E" },
  { query: "trademark portfolio", expectedSubcategory: "4E" },
  { query: "intellectual property", expectedSubcategory: "4E" },
  { query: "licensing rights", expectedSubcategory: "4E" },
  { query: "trade secrets", expectedSubcategory: "4E" },

  // Block 30 (4F): Luxury & Collectible Assets
  { query: "fine art collection", expectedSubcategory: "4F" },
  { query: "vintage wine cellar", expectedSubcategory: "4F" },
  { query: "luxury timepiece", expectedSubcategory: "4F" },
  { query: "classic collector car", expectedSubcategory: "4F" },
  { query: "rare jewelry", expectedSubcategory: "4F" },

  // Block 31 (5A): Raw Earth Materials & Ores
  { query: "granite", expectedSubcategory: "5A" },
  { query: "limestone", expectedSubcategory: "5A" },
  { query: "mineral", expectedSubcategory: "5A" },
  { query: "sediment", expectedSubcategory: "5A" },
  { query: "quartz", expectedSubcategory: "5A" },

  // Block 32 (5B): Organic Substances & Biomass
  { query: "timber", expectedSubcategory: "5B" },
  { query: "cellulose", expectedSubcategory: "5B" },
  { query: "biomass", expectedSubcategory: "5B" },
  { query: "wool", expectedSubcategory: "5B" },
  { query: "cotton", expectedSubcategory: "5B" },

  // Block 33 (5C): Base Chemical Elements & Compounds
  { query: "isotope", expectedSubcategory: "5C" },
  { query: "molecule", expectedSubcategory: "5C" },
  { query: "acid", expectedSubcategory: "5C" },
  { query: "polymer", expectedSubcategory: "5C" },
  { query: "solvent", expectedSubcategory: "5C" },

  // Block 34 (5D): High-Performance & Engineered Materials
  { query: "graphene", expectedSubcategory: "5D" },
  { query: "carbon composite", expectedSubcategory: "5D" },
  { query: "titanium alloy", expectedSubcategory: "5D" },
  { query: "aerogel", expectedSubcategory: "5D" },
  { query: "kevlar", expectedSubcategory: "5D" },

  // Block 35 (5E): Non-Solid States & Atmospheric Phenomena
  { query: "plasma", expectedSubcategory: "5E" },
  { query: "gaseous state", expectedSubcategory: "5E" },
  { query: "steam", expectedSubcategory: "5E" },
  { query: "atmospheric fog", expectedSubcategory: "5E" },
  { query: "lightning bolt", expectedSubcategory: "5E" },

  // Block 36 (5F): Micro-Mass, Cellular & Quantum Particles
  { query: "photon", expectedSubcategory: "5F" },
  { query: "electron", expectedSubcategory: "5F" },
  { query: "quark", expectedSubcategory: "5F" },
  { query: "aerosol particle", expectedSubcategory: "5F" },
  { query: "quantum particle", expectedSubcategory: "5F" },

  // Block 37 (7A): Design & Aesthetic Movements
  { query: "art deco", expectedSubcategory: "7A" },
  { query: "bauhaus", expectedSubcategory: "7A" },
  { query: "minimalism", expectedSubcategory: "7A" },
  { query: "gothic", expectedSubcategory: "7A" },
  { query: "baroque", expectedSubcategory: "7A" },

  // Block 38 (7B): Historical Periods
  { query: "renaissance", expectedSubcategory: "7B" },
  { query: "victorian", expectedSubcategory: "7B" },
  { query: "medieval", expectedSubcategory: "7B" },
  { query: "antiquity", expectedSubcategory: "7B" },
  { query: "empire", expectedSubcategory: "7B" },

  // Block 39 (7C): Geologic & Cosmological Time
  { query: "jurassic", expectedSubcategory: "7C" },
  { query: "ice age", expectedSubcategory: "7C" },
  { query: "pleistocene epoch", expectedSubcategory: "7C" },
  { query: "cambrian period", expectedSubcategory: "7C" },
  { query: "geological millennium", expectedSubcategory: "7C" },

  // Block 40 (7D): Speculative & Sci-Fi Timelines
  { query: "cyberpunk future", expectedSubcategory: "7D" },
  { query: "post-apocalyptic timeline", expectedSubcategory: "7D" },
  { query: "solarpunk era", expectedSubcategory: "7D" },
  { query: "space age sci-fi", expectedSubcategory: "7D" },
  { query: "dystopian future", expectedSubcategory: "7D" },

  // Block 41 (7E): Subcultures
  { query: "punk culture", expectedSubcategory: "7E" },
  { query: "goth subculture", expectedSubcategory: "7E" },
  { query: "sneakerhead community", expectedSubcategory: "7E" },
  { query: "steampunk aesthetic", expectedSubcategory: "7E" },
  { query: "skater culture", expectedSubcategory: "7E" },

  // Block 42 (7F): Experiential & Psychological Time Triggers
  { query: "childhood memories", expectedSubcategory: "7F" },
  { query: "midlife phase", expectedSubcategory: "7F" },
  { query: "empty nest chapter", expectedSubcategory: "7F" },
  { query: "quarter-life crisis", expectedSubcategory: "7F" },
  { query: "nostalgic reminiscence", expectedSubcategory: "7F" },

  // Block 43 (7G): Technological & Socioeconomic Movements
  { query: "industrial revolution", expectedSubcategory: "7G" },
  { query: "information age", expectedSubcategory: "7G" },
  { query: "space race", expectedSubcategory: "7G" },
  { query: "dot com boom", expectedSubcategory: "7G" },
  { query: "atomic age", expectedSubcategory: "7G" },

  // Block 44 (8A): Philosophies & Ideologies
  { query: "existentialism", expectedSubcategory: "8A" },
  { query: "philosophy", expectedSubcategory: "8A" },
  { query: "marxism", expectedSubcategory: "8A" },
  { query: "stoicism", expectedSubcategory: "8A" },
  { query: "humanism", expectedSubcategory: "8A" },

  // Block 45 (8B): Legal & Law
  { query: "constitutional doctrine", expectedSubcategory: "8B" },
  { query: "jurisprudence", expectedSubcategory: "8B" },
  { query: "statutory law", expectedSubcategory: "8B" },
  { query: "tort law", expectedSubcategory: "8B" },
  { query: "legal precedent", expectedSubcategory: "8B" },

  // Block 46 (8C): Taxonomy & Classification
  { query: "biological taxonomy", expectedSubcategory: "8C" },
  { query: "classification schema", expectedSubcategory: "8C" },
  { query: "phylogenetics hierarchy", expectedSubcategory: "8C" },
  { query: "index catalog", expectedSubcategory: "8C" },
  { query: "nested taxonomy", expectedSubcategory: "8C" },

  // Block 47 (8D): Somatic, Emotional & Felt States
  { query: "melancholy", expectedSubcategory: "8D" },
  { query: "euphoria", expectedSubcategory: "8D" },
  { query: "somatic tension", expectedSubcategory: "8D" },
  { query: "grief feeling", expectedSubcategory: "8D" },
  { query: "profound comfort", expectedSubcategory: "8D" },

  // Block 48 (8E): Notation & Symbolic Codes
  { query: "morse code", expectedSubcategory: "8E" },
  { query: "sheet music notation", expectedSubcategory: "8E" },
  { query: "phonetic alphabet", expectedSubcategory: "8E" },
  { query: "hieroglyphs", expectedSubcategory: "8E" },
  { query: "binary code notation", expectedSubcategory: "8E" },

  // Block 49 (8F): Aesthetics & Critical Theory
  { query: "postmodernism", expectedSubcategory: "8F" },
  { query: "deconstruction theory", expectedSubcategory: "8F" },
  { query: "semiotics", expectedSubcategory: "8F" },
  { query: "critical theory", expectedSubcategory: "8F" },
  { query: "phenomenology", expectedSubcategory: "8F" },

  // Block 50 (8G): Vernacular, Slang & Idioms
  { query: "internet slang", expectedSubcategory: "8G" },
  { query: "regional colloquialism", expectedSubcategory: "8G" },
  { query: "idiomatic expression", expectedSubcategory: "8G" },
  { query: "slang jargon", expectedSubcategory: "8G" },
  { query: "vernacular dialect", expectedSubcategory: "8G" },

  // Block 51 (9A): High Skilled Labor
  { query: "artisan", expectedSubcategory: "9A" },
  { query: "developer", expectedSubcategory: "9A" },
  { query: "engineer", expectedSubcategory: "9A" },
  { query: "chef", expectedSubcategory: "9A" },
  { query: "architect", expectedSubcategory: "9A" },

  // Block 52 (9B): Narrative & Character Archetypes
  { query: "archetype", expectedSubcategory: "9B" },
  { query: "protagonist", expectedSubcategory: "9B" },
  { query: "antagonist", expectedSubcategory: "9B" },
  { query: "fictional character", expectedSubcategory: "9B" },
  { query: "pop culture icon", expectedSubcategory: "9B" },

  // Block 53 (9C): Curators & Culture
  { query: "archivist", expectedSubcategory: "9C" },
  { query: "curator", expectedSubcategory: "9C" },
  { query: "tastemaker", expectedSubcategory: "9C" },
  { query: "museum", expectedSubcategory: "9C" },
  { query: "gallery", expectedSubcategory: "9C" },

  // Block 54 (9F): Entertainment & Performing Figures
  { query: "actor", expectedSubcategory: "9F" },
  { query: "performer", expectedSubcategory: "9F" },
  { query: "entertainer", expectedSubcategory: "9F" },
  { query: "on screen", expectedSubcategory: "9F" },
  { query: "cast member", expectedSubcategory: "9F" },

  // Block 55 (9G): Music & Recording Artists
  { query: "musician", expectedSubcategory: "9G" },
  { query: "vocalist", expectedSubcategory: "9G" },
  { query: "songwriter", expectedSubcategory: "9G" },
  { query: "recording artist", expectedSubcategory: "9G" },
  { query: "front person", expectedSubcategory: "9G" },

  // Block 56 (9H): Athletes & Sports
  { query: "athlete", expectedSubcategory: "9H" },
  { query: "competitor", expectedSubcategory: "9H" },
  { query: "sports person", expectedSubcategory: "9H" },
  { query: "olympian", expectedSubcategory: "9H" },
  { query: "all star", expectedSubcategory: "9H" },

  // Block 57 (9I): Business, Tech & Innovation Figures
  { query: "entrepreneur", expectedSubcategory: "9I" },
  { query: "founder", expectedSubcategory: "9I" },
  { query: "executive", expectedSubcategory: "9I" },
  { query: "innovator", expectedSubcategory: "9I" },
  { query: "ceo", expectedSubcategory: "9I" },

  // Block 58 (9J): Politicians
  { query: "statesman", expectedSubcategory: "9J" },
  { query: "legislator", expectedSubcategory: "9J" },
  { query: "diplomat", expectedSubcategory: "9J" },
  { query: "public official", expectedSubcategory: "9J" },
  { query: "governance", expectedSubcategory: "9J" },

  // Block 59 (9K): Activists & Advocacy
  { query: "advocate", expectedSubcategory: "9K" },
  { query: "campaigner", expectedSubcategory: "9K" },
  { query: "reformer", expectedSubcategory: "9K" },
  { query: "humanitarian", expectedSubcategory: "9K" },
  { query: "changemaker", expectedSubcategory: "9K" },

  // Block 60 (9N): Scientific & Academic Figures
  { query: "research scientist", expectedSubcategory: "9N" },
  { query: "university scholar", expectedSubcategory: "9N" },
  { query: "academic researcher", expectedSubcategory: "9N" },
  { query: "laboratory scientist", expectedSubcategory: "9N" },
  { query: "theoretical physicist", expectedSubcategory: "9N" },

  // Block 61 (9O): Religious & Spiritual Figures
  { query: "spiritual leader", expectedSubcategory: "9O" },
  { query: "religious cleric", expectedSubcategory: "9O" },
  { query: "monk", expectedSubcategory: "9O" },
  { query: "theologian", expectedSubcategory: "9O" },
  { query: "priest", expectedSubcategory: "9O" },

  // Block 62 (9P): Online Creators & Influencers
  { query: "youtuber", expectedSubcategory: "9P" },
  { query: "streamer", expectedSubcategory: "9P" },
  { query: "influencer", expectedSubcategory: "9P" },
  { query: "vlogger", expectedSubcategory: "9P" },
  { query: "content creator", expectedSubcategory: "9P" },

  // Block 63 (9Q): Authors & Literary Figures
  { query: "novelist", expectedSubcategory: "9Q" },
  { query: "poet", expectedSubcategory: "9Q" },
  { query: "playwright", expectedSubcategory: "9Q" },
  { query: "essayist", expectedSubcategory: "9Q" },
  { query: "literary author", expectedSubcategory: "9Q" },

  // Block 64 (9R): Models & Fashion Personalities
  { query: "supermodel", expectedSubcategory: "9R" },
  { query: "runway model", expectedSubcategory: "9R" },
  { query: "fashion ambassador", expectedSubcategory: "9R" },
  { query: "haute couture model", expectedSubcategory: "9R" },
  { query: "editorial model", expectedSubcategory: "9R" },

  // Block 65 (10A): Scheduled Experiences & Shows
  { query: "gala event", expectedSubcategory: "10A" },
  { query: "broadway", expectedSubcategory: "10A" },
  { query: "concert", expectedSubcategory: "10A" },
  { query: "spectacle", expectedSubcategory: "10A" },
  { query: "theater", expectedSubcategory: "10A" },

  // Block 66 (10B): Gatherings & Celebrations
  { query: "wedding", expectedSubcategory: "10B" },
  { query: "celebration", expectedSubcategory: "10B" },
  { query: "birthday", expectedSubcategory: "10B" },
  { query: "ritual", expectedSubcategory: "10B" },
  { query: "ceremony", expectedSubcategory: "10B" },

  // Block 67 (10C): Operations & Mobilizations
  { query: "mobilization", expectedSubcategory: "10C" },
  { query: "operation", expectedSubcategory: "10C" },
  { query: "volunteer", expectedSubcategory: "10C" },
  { query: "logistics", expectedSubcategory: "10C" },
  { query: "deployment", expectedSubcategory: "10C" },

  // Block 68 (10E): Natural & Geological Events
  { query: "thunderstorm", expectedSubcategory: "10E" },
  { query: "earthquake", expectedSubcategory: "10E" },
  { query: "disaster", expectedSubcategory: "10E" },
  { query: "avalanche", expectedSubcategory: "10E" },
  { query: "eruption", expectedSubcategory: "10E" },

  // Block 69 (10F): Human-Caused Disasters & Pandemics
  { query: "industrial disaster", expectedSubcategory: "10F" },
  { query: "chemical spill", expectedSubcategory: "10F" },
  { query: "viral pandemic", expectedSubcategory: "10F" },
  { query: "nuclear fallout", expectedSubcategory: "10F" },
  { query: "oil spill", expectedSubcategory: "10F" },

  // Block 70 (10G): Geopolitical Conflicts, Wars & Revolutions
  { query: "world war", expectedSubcategory: "10G" },
  { query: "civil war", expectedSubcategory: "10G" },
  { query: "revolution", expectedSubcategory: "10G" },
  { query: "historic conflict", expectedSubcategory: "10G" },
  { query: "geopolitical crisis", expectedSubcategory: "10G" },

  // Block 71 (11A): Competitive Sports & Athletics
  { query: "athletic", expectedSubcategory: "11A" },
  { query: "tournament", expectedSubcategory: "11A" },
  { query: "championship", expectedSubcategory: "11A" },
  { query: "referee", expectedSubcategory: "11A" },
  { query: "league", expectedSubcategory: "11A" },

  // Block 72 (11B): Informal Recreational Activities
  { query: "recreation", expectedSubcategory: "11B" },
  { query: "leisure", expectedSubcategory: "11B" },
  { query: "hiking", expectedSubcategory: "11B" },
  { query: "camping", expectedSubcategory: "11B" },
  { query: "swimming", expectedSubcategory: "11B" },

  // Block 73 (11C): Crafts, Maker & Materials
  { query: "pottery", expectedSubcategory: "11C" },
  { query: "knitting", expectedSubcategory: "11C" },
  { query: "woodworking", expectedSubcategory: "11C" },
  { query: "painting", expectedSubcategory: "11C" },
  { query: "crafting", expectedSubcategory: "11C" },

  // Block 74 (11D): Culinary & Beverage
  { query: "gastronomy", expectedSubcategory: "11D" },
  { query: "baking", expectedSubcategory: "11D" },
  { query: "mixology", expectedSubcategory: "11D" },
  { query: "culinary", expectedSubcategory: "11D" },
  { query: "brewing", expectedSubcategory: "11D" },

  // Block 75 (11E): Devotional, Spiritual & Meditative Practices
  { query: "meditation", expectedSubcategory: "11E" },
  { query: "liturgy", expectedSubcategory: "11E" },
  { query: "prayer", expectedSubcategory: "11E" },
  { query: "ritualism", expectedSubcategory: "11E" },
  { query: "worship", expectedSubcategory: "11E" },

  // Block 76 (11F): Performing Arts & Instrumentation
  { query: "instrument practice", expectedSubcategory: "11F" },
  { query: "theatrical acting", expectedSubcategory: "11F" },
  { query: "dance performance", expectedSubcategory: "11F" },
  { query: "orchestral play", expectedSubcategory: "11F" },
  { query: "stage performance", expectedSubcategory: "11F" },

  // Block 77 (11G): Collecting
  { query: "numismatics", expectedSubcategory: "11G" },
  { query: "memorabilia", expectedSubcategory: "11G" },
  { query: "antiquities", expectedSubcategory: "11G" },
  { query: "philately", expectedSubcategory: "11G" },
  { query: "curating", expectedSubcategory: "11G" },

  // Block 78 (11H): Gardening
  { query: "gardening", expectedSubcategory: "11H" },
  { query: "botany", expectedSubcategory: "11H" },
  { query: "horticulture", expectedSubcategory: "11H" },
  { query: "landscaping", expectedSubcategory: "11H" },
  { query: "cultivation", expectedSubcategory: "11H" },

  // Block 79 (11I): Games
  { query: "strategy game", expectedSubcategory: "11I" },
  { query: "grandmaster play", expectedSubcategory: "11I" },
  { query: "board game", expectedSubcategory: "11I" },
  { query: "card game", expectedSubcategory: "11I" },
  { query: "chess match", expectedSubcategory: "11I" },

  // Block 80 (11J): Media Appreciation
  { query: "cinephile", expectedSubcategory: "11J" },
  { query: "movie watching", expectedSubcategory: "11J" },
  { query: "film streaming", expectedSubcategory: "11J" },
  { query: "franchise tracking", expectedSubcategory: "11J" },
  { query: "pop culture", expectedSubcategory: "11J" },

  // Block 81 (11K): Languages
  { query: "linguistics", expectedSubcategory: "11K" },
  { query: "polyglot", expectedSubcategory: "11K" },
  { query: "book reading", expectedSubcategory: "11K" },
  { query: "studying", expectedSubcategory: "11K" },
  { query: "self education", expectedSubcategory: "11K" },

  // Block 82 (11L): Music Fan
  { query: "audiophile", expectedSubcategory: "11L" },
  { query: "discography", expectedSubcategory: "11L" },
  { query: "music listening", expectedSubcategory: "11L" },
  { query: "playlist creation", expectedSubcategory: "11L" },
  { query: "album listening", expectedSubcategory: "11L" },

  // Block 83 (11M): Video Gamer
  { query: "video game", expectedSubcategory: "11M" },
  { query: "single player", expectedSubcategory: "11M" },
  { query: "narrative game", expectedSubcategory: "11M" },
  { query: "questline", expectedSubcategory: "11M" },
  { query: "open world", expectedSubcategory: "11M" },

  // Block 84 (11N): Writing
  { query: "journaling", expectedSubcategory: "11N" },
  { query: "poetry", expectedSubcategory: "11N" },
  { query: "fiction writing", expectedSubcategory: "11N" },
  { query: "blogging", expectedSubcategory: "11N" },
  { query: "memoir writing", expectedSubcategory: "11N" },

  // Block 85 (11O): Beauty & Personal Care
  { query: "skincare routine", expectedSubcategory: "11O" },
  { query: "makeup art", expectedSubcategory: "11O" },
  { query: "beauty practice", expectedSubcategory: "11O" },
  { query: "cosmetics routine", expectedSubcategory: "11O" },
  { query: "hair styling", expectedSubcategory: "11O" },

  // Block 86 (11P): Family, Parenting & Relationships
  { query: "parenting practice", expectedSubcategory: "11P" },
  { query: "family life", expectedSubcategory: "11P" },
  { query: "child rearing", expectedSubcategory: "11P" },
  { query: "relationship care", expectedSubcategory: "11P" },
  { query: "parental guidance", expectedSubcategory: "11P" },

  // Block 87 (11Q): Personal Finance
  { query: "budget tracking", expectedSubcategory: "11Q" },
  { query: "personal investing", expectedSubcategory: "11Q" },
  { query: "wealth building", expectedSubcategory: "11Q" },
  { query: "financial planning", expectedSubcategory: "11Q" },
  { query: "side hustle", expectedSubcategory: "11Q" },

  // Block 88 (11R): Content Creation
  { query: "content creation", expectedSubcategory: "11R" },
  { query: "youtuber vlog", expectedSubcategory: "11R" },
  { query: "live streaming", expectedSubcategory: "11R" },
  { query: "video creation", expectedSubcategory: "11R" },
  { query: "vlogging practice", expectedSubcategory: "11R" },

  // Block 89 (11S): Pets & Animal Care
  { query: "pet care", expectedSubcategory: "11S" },
  { query: "dog training", expectedSubcategory: "11S" },
  { query: "domestic pet", expectedSubcategory: "11S" },
  { query: "house cat", expectedSubcategory: "11S" },
  { query: "companion dog", expectedSubcategory: "11S" },

  // Block 90 (11T): Holistic Health & Wellness
  { query: "workout", expectedSubcategory: "11T" },
  { query: "nutrition tracking", expectedSubcategory: "11T" },
  { query: "fitness goals", expectedSubcategory: "11T" },
  { query: "meal prep", expectedSubcategory: "11T" },
  { query: "habit tracking", expectedSubcategory: "11T" },

  // Block 91 (11BB): Cars
  { query: "car tuning", expectedSubcategory: "11BB" },
  { query: "auto restoration", expectedSubcategory: "11BB" },
  { query: "track day", expectedSubcategory: "11BB" },
  { query: "car enthusiast", expectedSubcategory: "11BB" },
  { query: "automotive hobby", expectedSubcategory: "11BB" },

  // Block 92 (11CC): Home & Renovations
  { query: "home repair", expectedSubcategory: "11CC" },
  { query: "diy woodworking", expectedSubcategory: "11CC" },
  { query: "interior styling", expectedSubcategory: "11CC" },
  { query: "home improvement", expectedSubcategory: "11CC" },
  { query: "furniture restoration", expectedSubcategory: "11CC" },

  // Block 93 (11EE): Biological & Botanical Health Practices
  { query: "botanical remedy", expectedSubcategory: "11EE" },
  { query: "herbal health", expectedSubcategory: "11EE" },
  { query: "plant medicine", expectedSubcategory: "11EE" },
  { query: "biological signaling", expectedSubcategory: "11EE" },
  { query: "natural protocol", expectedSubcategory: "11EE" },

  // Block 94 (12A): Natural, Physical & Life Sciences
  { query: "physics degree", expectedSubcategory: "12A" },
  { query: "university", expectedSubcategory: "12A" },
  { query: "physics", expectedSubcategory: "12A" },
  { query: "biology", expectedSubcategory: "12A" },
  { query: "chemistry", expectedSubcategory: "12A" },

  // Block 95 (12B): Cognitive & Behavioral Sciences
  { query: "psychology", expectedSubcategory: "12B" },
  { query: "sociology", expectedSubcategory: "12B" },
  { query: "cognitive model", expectedSubcategory: "12B" },
  { query: "behavioral economics", expectedSubcategory: "12B" },
  { query: "consciousness theory", expectedSubcategory: "12B" },

  // Block 96 (12C): Formal, Mathematical & Systems Sciences
  { query: "geometry", expectedSubcategory: "12C" },
  { query: "proof", expectedSubcategory: "12C" },
  { query: "computer science", expectedSubcategory: "12C" },
  { query: "systems theory", expectedSubcategory: "12C" },
  { query: "statistics", expectedSubcategory: "12C" },

  // Block 97 (12D): Humanities & Cultural Studies
  { query: "history discipline", expectedSubcategory: "12D" },
  { query: "philosophy field", expectedSubcategory: "12D" },
  { query: "literary studies", expectedSubcategory: "12D" },
  { query: "art history", expectedSubcategory: "12D" },
  { query: "cultural studies", expectedSubcategory: "12D" },

  // Block 98 (12E): Applied & Professional Fields
  { query: "medical field", expectedSubcategory: "12E" },
  { query: "clinical care", expectedSubcategory: "12E" },
  { query: "patient treatment", expectedSubcategory: "12E" },
  { query: "engineering discipline", expectedSubcategory: "12E" },
  { query: "legal discipline", expectedSubcategory: "12E" },

  // Block 99 (12F): History & Military Studies
  { query: "military history", expectedSubcategory: "12F" },
  { query: "historical research", expectedSubcategory: "12F" },
  { query: "historiography", expectedSubcategory: "12F" },
  { query: "historic battle", expectedSubcategory: "12F" },
  { query: "military historiography", expectedSubcategory: "12F" },

  // Block 100 (12G): Governance, Policy & Agencies
  { query: "compliance", expectedSubcategory: "12G" },
  { query: "filing", expectedSubcategory: "12G" },
  { query: "protocol", expectedSubcategory: "12G" },
  { query: "regulation", expectedSubcategory: "12G" },
  { query: "bureaucracy", expectedSubcategory: "12G" },

  // Block 101 (12H): Education & Pedagogy
  { query: "pedagogy", expectedSubcategory: "12H" },
  { query: "curriculum design", expectedSubcategory: "12H" },
  { query: "learning sciences", expectedSubcategory: "12H" },
  { query: "educational theory", expectedSubcategory: "12H" },
  { query: "instructional technology", expectedSubcategory: "12H" },

  // Block 102 (12I): Environmental & Earth Sciences
  { query: "climatology", expectedSubcategory: "12I" },
  { query: "meteorology", expectedSubcategory: "12I" },
  { query: "oceanography", expectedSubcategory: "12I" },
  { query: "geology", expectedSubcategory: "12I" },
  { query: "hydrology", expectedSubcategory: "12I" },

  // Block 103 (12J): Agricultural & Food Sciences
  { query: "agronomy", expectedSubcategory: "12J" },
  { query: "animal husbandry", expectedSubcategory: "12J" },
  { query: "veterinary medicine", expectedSubcategory: "12J" },
  { query: "crop science", expectedSubcategory: "12J" },
  { query: "horticulture science", expectedSubcategory: "12J" },

  // Block 104 (12K): Communication & Journalism Studies
  { query: "mass communication", expectedSubcategory: "12K" },
  { query: "journalism studies", expectedSubcategory: "12K" },
  { query: "media theory", expectedSubcategory: "12K" },
  { query: "public relations research", expectedSubcategory: "12K" },
  { query: "rhetoric", expectedSubcategory: "12K" },

  // Block 105 (12L): Economic Concepts & Indicators
  { query: "inflation", expectedSubcategory: "12L" },
  { query: "recession", expectedSubcategory: "12L" },
  { query: "GDP", expectedSubcategory: "12L" },
  { query: "unemployment rate", expectedSubcategory: "12L" },
  { query: "interest rate", expectedSubcategory: "12L" },

  // Block 106 (13A): Software, Code & Frameworks
  { query: "compiler", expectedSubcategory: "13A" },
  { query: "algorithm", expectedSubcategory: "13A" },
  { query: "script", expectedSubcategory: "13A" },
  { query: "codebase", expectedSubcategory: "13A" },
  { query: "program", expectedSubcategory: "13A" },

  // Block 107 (13B): Consumer Electronics & Personal Computing
  { query: "consumer electronics", expectedSubcategory: "13B" },
  { query: "operating system", expectedSubcategory: "13B" },
  { query: "personal computer", expectedSubcategory: "13B" },
  { query: "smartphone hardware", expectedSubcategory: "13B" },
  { query: "tablet device", expectedSubcategory: "13B" },

  // Block 108 (13C): Artificial Intelligence & Autonomous Systems
  { query: "machine learning", expectedSubcategory: "13C" },
  { query: "neural network", expectedSubcategory: "13C" },
  { query: "ai model", expectedSubcategory: "13C" },
  { query: "autonomous agent", expectedSubcategory: "13C" },
  { query: "deep learning", expectedSubcategory: "13C" },

  // Block 109 (13D): Infrastructure, Cloud & Cybersecurity
  { query: "cloud server", expectedSubcategory: "13D" },
  { query: "cybersecurity", expectedSubcategory: "13D" },
  { query: "database engine", expectedSubcategory: "13D" },
  { query: "network protocol", expectedSubcategory: "13D" },
  { query: "devops", expectedSubcategory: "13D" },

  // Block 110 (13E): Hardware, Microelectronics & Robotics
  { query: "microprocessor", expectedSubcategory: "13E" },
  { query: "circuit board", expectedSubcategory: "13E" },
  { query: "semiconductor", expectedSubcategory: "13E" },
  { query: "embedded system", expectedSubcategory: "13E" },
  { query: "robotics", expectedSubcategory: "13E" },

  // Block 111 (13F): Web, Mobile & Platform Engineering
  { query: "web app", expectedSubcategory: "13F" },
  { query: "mobile framework", expectedSubcategory: "13F" },
  { query: "frontend", expectedSubcategory: "13F" },
  { query: "backend", expectedSubcategory: "13F" },
  { query: "rest api", expectedSubcategory: "13F" },

  // Block 112 (13G): Digital Assets
  { query: "blockchain", expectedSubcategory: "13G" },
  { query: "nft", expectedSubcategory: "13G" },
  { query: "domain name", expectedSubcategory: "13G" },
  { query: "wallet", expectedSubcategory: "13G" },
  { query: "ledger", expectedSubcategory: "13G" },

  // Block 113 (13H): Hobbyist Technology
  { query: "hardware modding", expectedSubcategory: "13H" },
  { query: "electronics tinkering", expectedSubcategory: "13H" },
  { query: "diy computing", expectedSubcategory: "13H" },
  { query: "maker hardware", expectedSubcategory: "13H" },
  { query: "circuit building", expectedSubcategory: "13H" },

  // Block 114 (13I): Systemic Workflows & Digital Operations
  { query: "automation", expectedSubcategory: "13I" },
  { query: "pipeline", expectedSubcategory: "13I" },
  { query: "trigger", expectedSubcategory: "13I" },
  { query: "workflow", expectedSubcategory: "13I" },
  { query: "integration", expectedSubcategory: "13I" },

  // Block 115 (Semantic Cache Hits): 15 variations (~10% of total) to test semantic similarity
  { query: "tokyo city", expectedSubcategory: "1A" },
  { query: "the grand canyon", expectedSubcategory: "1B" },
  { query: "kitchen room", expectedSubcategory: "1C" },
  { query: "united states of america", expectedSubcategory: "1D" },
  { query: "planet mars", expectedSubcategory: "1E" },
  { query: "louvre museum", expectedSubcategory: "1F" },
  { query: "chanel fashion", expectedSubcategory: "2A" },
  { query: "toyota car", expectedSubcategory: "2C" },
  { query: "berkshire hathaway inc", expectedSubcategory: "2D" },
  { query: "nike shoes", expectedSubcategory: "2E" },
  { query: "marriott hotel", expectedSubcategory: "2H" },
  { query: "mcdonalds restaurant", expectedSubcategory: "2I" },
  { query: "cnn news", expectedSubcategory: "2J" },
  { query: "apple technology", expectedSubcategory: "2K" },
  { query: "harry potter book", expectedSubcategory: "3A" }
];

interface CategoryMetrics {
  total: number;
  correct: number;
  wrong: number;
  errors: number;
  cacheHits: number;
  nliBypass: number;
  fullGemini: number;
  geminiCostUsd: number;
}

interface FailedQueryRecord {
  query: string;
  category: string;
  expectedCode: string;
  expectedName: string;
  gotCode: string | null;
  gotName: string;
  routeTier: string;
  cost: number;
}

function padR(str: string, len: number): string {
  return str.padEnd(len, " ");
}

function padL(str: string, len: number): string {
  return str.padStart(len, " ");
}

function printEvaluationReport(
  processedCount: number,
  totalScheduled: number,
  totalCostUsd: number,
  stats: { cacheHits: number; nliBypass: number; fullGemini: number; errors: number; correct: number; wrong: number },
  categoryStats: Record<string, CategoryMetrics>,
  detailedFailedQueries: FailedQueryRecord[],
  isInterrupted: boolean = false
) {
  if (processedCount === 0) {
    console.log("\n⚠️ No queries were completed before termination.\n");
    return;
  }

  const averageCostPerQuery = totalCostUsd / processedCount;
  const costPerMillion = averageCostPerQuery * 1000000;

  // 1. Category-Wise Performance & Layer Matrix Table
  console.log(`\n========================================================================================================================`);
  console.log(`                 CATEGORY-WISE PERFORMANCE & LAYER BREAKDOWN ${isInterrupted ? `(INTERRUPTED: ${processedCount}/${totalScheduled} QUERIES)` : `(ALL ${processedCount} QUERIES)`}`);
  console.log(`========================================================================================================================`);
  console.log(`┌────────────┬───────┬─────────┬────────┬───────────┬────────────────┬─────────────────┬────────────────┬──────────────┐`);
  console.log(`│ Category   │ Total │ Passed  │ Failed │ Accuracy  │ 🟢 Cache (L1)  │ 🟢 Local AI(L2) │ 🔴 Gemini (L3) │ Gemini Cost  │`);
  console.log(`├────────────┼───────┼─────────┼────────┼───────────┼────────────────┼─────────────────┼────────────────┼──────────────┤`);

  let totTotal = 0;
  let totCorrect = 0;
  let totWrong = 0;
  let totCache = 0;
  let totLocal = 0;
  let totGemini = 0;
  let totCost = 0;

  for (const cat of Object.keys(categoryStats)) {
    const m = categoryStats[cat];
    if (m.total === 0) continue;
    totTotal += m.total;
    totCorrect += m.correct;
    totWrong += m.wrong;
    totCache += m.cacheHits;
    totLocal += m.nliBypass;
    totGemini += m.fullGemini;
    totCost += m.geminiCostUsd;

    const accStr = `${((m.correct / m.total) * 100).toFixed(1)}%`;
    const cacheStr = `${m.cacheHits.toString().padStart(3)} (${((m.cacheHits / m.total) * 100).toFixed(1).padStart(5)}%)`;
    const localStr = `${m.nliBypass.toString().padStart(3)} (${((m.nliBypass / m.total) * 100).toFixed(1).padStart(5)}%)`;
    const geminiStr = `${m.fullGemini.toString().padStart(3)} (${((m.fullGemini / m.total) * 100).toFixed(1).padStart(5)}%)`;
    const costStr = `$${m.geminiCostUsd.toFixed(6)}`;

    console.log(`│ ${padR(cat, 10)} │ ${padL(m.total.toString(), 5)} │ ${padL(m.correct.toString(), 7)} │ ${padL(m.wrong.toString(), 6)} │ ${padL(accStr, 9)} │ ${padL(cacheStr, 14)} │ ${padL(localStr, 15)} │ ${padL(geminiStr, 14)} │ ${padL(costStr, 12)} │`);
  }

  const totAccStr = totTotal > 0 ? `${((totCorrect / totTotal) * 100).toFixed(1)}%` : "0.0%";
  const totCacheStr = totTotal > 0 ? `${totCache.toString().padStart(3)} (${((totCache / totTotal) * 100).toFixed(1).padStart(5)}%)` : "  0 ( 0.0%)";
  const totLocalStr = totTotal > 0 ? `${totLocal.toString().padStart(3)} (${((totLocal / totTotal) * 100).toFixed(1).padStart(5)}%)` : "  0 ( 0.0%)";
  const totGeminiStr = totTotal > 0 ? `${totGemini.toString().padStart(3)} (${((totGemini / totTotal) * 100).toFixed(1).padStart(5)}%)` : "  0 ( 0.0%)";
  const totCostStr = `$${totCost.toFixed(6)}`;

  console.log(`├────────────┼───────┼─────────┼────────┼───────────┼────────────────┼─────────────────┼────────────────┼──────────────┤`);
  console.log(`│ ${padR("TOTAL", 10)} │ ${padL(totTotal.toString(), 5)} │ ${padL(totCorrect.toString(), 7)} │ ${padL(totWrong.toString(), 6)} │ ${padL(totAccStr, 9)} │ ${padL(totCacheStr, 14)} │ ${padL(totLocalStr, 15)} │ ${padL(totGeminiStr, 14)} │ ${padL(totCostStr, 12)} │`);
  console.log(`└────────────┴───────┴─────────┴────────┴───────────┴────────────────┴─────────────────┴────────────────┴──────────────┘`);

  // 2. Overall Pipeline Summary
  console.log(`\n==================================================`);
  console.log(`REAL COST BENCHMARK SUMMARY ${isInterrupted ? `(PARTIAL: ${processedCount}/${totalScheduled} QUERIES)` : `(ALL ${processedCount} QUERIES)`}`);
  console.log(`==================================================`);
  console.log(`Total Queries Run: ${processedCount}${isInterrupted ? ` (out of ${totalScheduled})` : ''}`);
  console.log(`Accuracy:          ${totTotal > 0 ? ((stats.correct / processedCount) * 100).toFixed(1) : 0.0}%`);
  console.log(`---`);
  console.log(`🟢 FREE - Cached (Identical/Similar Match):     ${stats.cacheHits} (${totTotal > 0 ? ((stats.cacheHits / processedCount) * 100).toFixed(1) : 0.0}%)`);
  console.log(`🟢 FREE - Local AI Only (High Confidence):      ${stats.nliBypass} (${totTotal > 0 ? ((stats.nliBypass / processedCount) * 100).toFixed(1) : 0.0}%)`);
  console.log(`🔴 PAID - Gemini AI Used (Needed Extra Help):   ${stats.fullGemini} (${totTotal > 0 ? ((stats.fullGemini / processedCount) * 100).toFixed(1) : 0.0}%)`);
  console.log(`Errors:            ${stats.errors}`);
  console.log(`---`);
  console.log(`Total Gemini Cost: $${totalCostUsd.toFixed(6)} USD`);
  console.log(`Avg Cost/Query:    $${averageCostPerQuery.toFixed(6)} USD`);
  console.log(`Est Cost / 1M:     $${costPerMillion.toFixed(2)} USD`);
  console.log(`==================================================\n`);

  // 3. Failed Queries Evaluation Section
  console.log(`========================================================================================================================`);
  console.log(`❌ TOTAL FAILED QUERIES FOR EVALUATION (${detailedFailedQueries.length} Failed / ${processedCount} Processed | Failure Rate: ${totTotal > 0 ? ((detailedFailedQueries.length / processedCount) * 100).toFixed(1) : 0.0}%)`);
  console.log(`========================================================================================================================`);

  if (detailedFailedQueries.length === 0) {
    console.log(`🎉 Perfect score! No failed queries so far.`);
  } else {
    const failedByCategory: Record<string, FailedQueryRecord[]> = {};
    for (const f of detailedFailedQueries) {
      if (!failedByCategory[f.category]) failedByCategory[f.category] = [];
      failedByCategory[f.category].push(f);
    }

    for (const [catName, fails] of Object.entries(failedByCategory)) {
      console.log(`\n📂 [${catName}] (${fails.length} failed ${fails.length === 1 ? 'query' : 'queries'}):`);
      fails.forEach((f, idx) => {
        console.log(`  ${idx + 1}. "${f.query}"`);
        console.log(`     • Expected: ${f.expectedCode} (${f.expectedName})`);
        console.log(`     • Got:      ${f.gotCode || "null"} (${f.gotName})`);
        console.log(`     • Route:    ${f.routeTier}`);
      });
    }
  }
  console.log(`\n========================================================================================================================\n`);
}

async function run() {
  console.log("Initializing Real Cost Benchmark Pipeline...");
  await connectDatabase();
  await connectRedis();
  await redisClient.flushAll(); // Clear previous cached results to ensure fresh run
  await embeddingService.init();
  const categorizerService = new CategorizerService();

  let totalCostUsd = 0;
  let processedQueriesCount = 0;
  let isShuttingDown = false;
  
  const stats = {
    cacheHits: 0,
    nliBypass: 0,
    fullGemini: 0,
    errors: 0,
    correct: 0,
    wrong: 0
  };

  const categoryOrder = [
    Category.PLACE,
    Category.BRAND,
    Category.MEDIA,
    Category.ASSETS,
    Category.MATTER,
    Category.ERA,
    Category.THEORY,
    Category.PERSONA,
    Category.EVENT,
    Category.PURSUIT,
    Category.FIELD,
    Category.TECHNOLOGY
  ];

  const categoryStats: Record<string, CategoryMetrics> = {};
  for (const cat of categoryOrder) {
    categoryStats[cat] = {
      total: 0,
      correct: 0,
      wrong: 0,
      errors: 0,
      cacheHits: 0,
      nliBypass: 0,
      fullGemini: 0,
      geminiCostUsd: 0
    };
  }

  const detailedFailedQueries: FailedQueryRecord[] = [];

  // Graceful Ctrl + C (SIGINT / SIGTERM) shutdown handler
  const handleInterrupt = async () => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`\n\n⚠️ Benchmark interrupted by user (Ctrl + C).`);
    console.log(`Generating performance & evaluation summary for ${processedQueriesCount} queries executed so far...\n`);
    printEvaluationReport(
      processedQueriesCount,
      testCases.length,
      totalCostUsd,
      stats,
      categoryStats,
      detailedFailedQueries,
      true
    );
    try {
      await redisClient.quit();
    } catch {}
    process.exit(0);
  };

  process.on("SIGINT", handleInterrupt);
  process.on("SIGTERM", handleInterrupt);

  console.log(`\n==================================================`);
  console.log(`Running Cost Benchmark (${testCases.length} Queries)`);
  console.log(`Press Ctrl + C at any time to stop and view results`);
  console.log(`==================================================\n`);

  for (let i = 0; i < testCases.length; i++) {
    if (isShuttingDown) break;
    const { query: q, expectedSubcategory: expected } = testCases[i];
    const catPrimitive = (expected && SUBCATEGORY_LOOKUP[expected]?.primitive) || "OTHER";

    if (!categoryStats[catPrimitive]) {
      categoryStats[catPrimitive] = {
        total: 0,
        correct: 0,
        wrong: 0,
        errors: 0,
        cacheHits: 0,
        nliBypass: 0,
        fullGemini: 0,
        geminiCostUsd: 0
      };
    }
    const catStat = categoryStats[catPrimitive];
    catStat.total++;

    console.log(`[${i + 1}/${testCases.length}] [${catPrimitive}] Query: "${q}" (Expected: ${expected})`);
    
    try {
      const result = await categorizerService.categorize("cost-bench", q);
      const category = result.subcategory_code;

      const isCorrect = expected === null 
        ? category === null 
        : (category === expected || expected.includes(category));

      const source = result.source || "";
      const routingTier = result.routing_tier || "";
      const validationStatus = result.validation?.status || "";
      const cost = result.telemetry?.geminiCostUsd || 0;
      totalCostUsd += cost;

      let routeTierLabel = "";
      if (source.includes("cache")) {
        stats.cacheHits++;
        catStat.cacheHits++;
        routeTierLabel = "🟢 FREE: CACHED (Found similar past query)";
        console.log(`  -> 🟢 FREE: CACHED (Found similar past query) | Cost: $0.00 | Result: ${category} [${isCorrect ? 'PASS' : 'FAIL'}]`);
      } else if (validationStatus === "skipped") {
        stats.nliBypass++;
        catStat.nliBypass++;
        routeTierLabel = "🟢 FREE: LOCAL AI ONLY (High confidence, skipped Gemini)";
        console.log(`  -> 🟢 FREE: LOCAL AI ONLY (High confidence, skipped Gemini) | Cost: $0.00 | Result: ${category} [${isCorrect ? 'PASS' : 'FAIL'}]`);
      } else {
        stats.fullGemini++;
        catStat.fullGemini++;
        catStat.geminiCostUsd += cost;
        routeTierLabel = `🔴 PAID: GEMINI AI USED (Low confidence, needed help) | Cost: $${cost.toFixed(6)}`;
        console.log(`  -> 🔴 PAID: GEMINI AI USED (Low confidence, needed help) | Cost: $${cost.toFixed(6)} | Result: ${category} [${isCorrect ? 'PASS' : 'FAIL'}]`);
      }

      if (isCorrect) {
        stats.correct++;
        catStat.correct++;
      } else {
        stats.wrong++;
        catStat.wrong++;
        const expectedName = (expected && SUBCATEGORY_LOOKUP[expected]?.name) || "Unknown";
        const gotName = (category && SUBCATEGORY_LOOKUP[category]?.name) || "None / Unknown";

        detailedFailedQueries.push({
          query: q,
          category: catPrimitive,
          expectedCode: expected,
          expectedName,
          gotCode: category,
          gotName,
          routeTier: routeTierLabel,
          cost
        });
      }
      
    } catch (e: any) {
      console.error(`  -> ERROR: ${e.message}`);
      stats.errors++;
      catStat.errors++;
    }

    processedQueriesCount++;
    await delay(500); // Prevent rate limiting
  }

  process.removeListener("SIGINT", handleInterrupt);
  process.removeListener("SIGTERM", handleInterrupt);

  printEvaluationReport(
    processedQueriesCount,
    testCases.length,
    totalCostUsd,
    stats,
    categoryStats,
    detailedFailedQueries,
    false
  );

  await redisClient.quit();
  process.exit(0);
}

run().catch(console.error);


