export enum Category {
  PLACE = "PLACE",
  BRAND = "BRAND",
  MEDIA = "MEDIA",
  ASSETS = "ASSETS",
  MATTER = "MATTER",
  ERA = "ERA",
  THEORY = "THEORY",
  PERSONA = "PERSONA",
  EVENT = "EVENT",
  PURSUIT = "PURSUIT",
  FIELD = "FIELD",
  TECHNOLOGY = "TECHNOLOGY",
}

export interface TaxonomyDefinition {
  code: string;
  primitive: string;
  name: string;
  longDefinition: string;
  shortDefinition: string;
  keywords: string[];
}

export const SUBCATEGORY_LOOKUP: Record<string, TaxonomyDefinition> = {
  "1A": {
    code: "1A",
    primitive: "PLACE",
    name: "Cities, Towns & Destinations",
    longDefinition: "Named human settlements, municipalities, resort regions, and tourist destinations defined by geographic boundaries.",
    shortDefinition: "Named human settlements, municipalities and resort regions.",
    keywords: ["tokyo","paris","marrakech","kyoto","dubai","singapore","metropolis","tourism","destination","hotel","london","mumbai","delhi"]
  },
  "1B": {
    code: "1B",
    primitive: "PLACE",
    name: "Natural Landscapes & Landmarks",
    longDefinition: "Unbuilt, naturally occurring physical terrain, geological formations, bodies of water, and wilderness zones.",
    shortDefinition: "Unbuilt, naturally occurring physical terrain and geological formations.",
    keywords: ["grand canyon","niagara falls","mount everest","sahara desert","amazon rainforest","fjord","glacier","coastline","valley","wilderness"]
  },
  "1C": {
    code: "1C",
    primitive: "PLACE",
    name: "Architecture & Interiors",
    longDefinition: "Enclosed, human-built structures, specific room types, residential dwellings, and indoor spatial layouts.",
    shortDefinition: "Enclosed, human-built structures and specific room types.",
    keywords: ["kitchen","apartment","cottage","studio","office","bedroom","warehouse","skyscraper","corridor","lounge"]
  },
  "1D": {
    code: "1D",
    primitive: "PLACE",
    name: "Borders & Territories",
    longDefinition: "Politically or legally defined land areas, national boundaries, sovereign territories, and administrative zones.",
    shortDefinition: "Politically or legally defined land areas and national boundaries.",
    keywords: ["usa","france","japan","canada","mexico","border","frontier","sovereignty","citizenship","continent"]
  },
  "1E": {
    code: "1E",
    primitive: "PLACE",
    name: "Cosmos & Astronomy",
    longDefinition: "Locations and spatial structures outside Earth's atmosphere, including celestial bodies, orbital zones, and deep space environments.",
    shortDefinition: "Locations and spatial structures outside Earth's atmosphere.",
    keywords: ["mars","jupiter","saturn","pluto","andromeda","galaxy","nebula","orbit","cosmos","supernova"]
  },
  "1F": {
    code: "1F",
    primitive: "PLACE",
    name: "Cultural & Civic Venues",
    longDefinition: "Public, community, or civic spaces designed for public gathering, education, art display, or civic administration.",
    shortDefinition: "Public, community and or civic spaces designed for public gathering.",
    keywords: ["louvre","smithsonian","moma","sydney opera house","british museum","museum hall","art gallery","concert hall","heritage site","exhibition space"]
  },
  "2A": {
    code: "2A",
    primitive: "BRAND",
    name: "Fashion, Jewelry & Luxury Brands",
    longDefinition: "Commercial fashion apparel, footwear, luxury couture houses, fine jewelry brands, luxury timepiece manufacturers, and designer accessory marques as corporate brand entities.",
    shortDefinition: "Fashion apparel, footwear and luxury couture houses.",
    keywords: ["chanel","gucci","rolex","cartier","louis vuitton","fashion label","couture","luxury house","designer brand","watchmaker"]
  },
  "2C": {
    code: "2C",
    primitive: "BRAND",
    name: "Automotive & Transport",
    longDefinition: "Vehicle manufacturers, automotive marques, aerospace companies, and personal mobility brand entities.",
    shortDefinition: "Vehicle manufacturers, automotive marques and aerospace companies.",
    keywords: ["toyota","bmw","tesla","ferrari","boeing","automotive","car manufacturer","aerospace","supercar","automaker"]
  },
  "2D": {
    code: "2D",
    primitive: "BRAND",
    name: "Corporate & Business",
    longDefinition: "General enterprise entities, parent conglomerates, holding companies, B2B firms, financial institutions, and general corporate enterprise marks.",
    shortDefinition: "General enterprise entities, parent conglomerates and holding companies.",
    keywords: ["berkshire hathaway","jpmorgan","walmart","general electric","ibm","conglomerate","holding company","retailer","enterprise","corporation"]
  },
  "2E": {
    code: "2E",
    primitive: "BRAND",
    name: "Sports, Fitness & Athletic Brands",
    longDefinition: "Professional sports franchises, competitive athletic leagues, sport-governing bodies, fitness-tech platforms, workout equipment brands, and activewear/lifestyle marks as corporate brand entities.",
    shortDefinition: "Sports franchises, athletic leagues, fitness-tech platforms, workout equipment and activewear brands.",
    keywords: ["nike","adidas","peloton","under armour","wwe","sports franchise","fitness brand","athletic brand","sports league","gym brand"]
  },
  "2H": {
    code: "2H",
    primitive: "BRAND",
    name: "Travel",
    longDefinition: "Commercial travel operators, hospitality chains, airlines, cruise lines, and lodging service brand entities.",
    shortDefinition: "Travel operators, hospitality chains and airlines.",
    keywords: ["marriott","delta","hilton","royal caribbean","airbnb","airline brand","hotel chain","cruise line","travel brand","lodging company"]
  },
  "2I": {
    code: "2I",
    primitive: "BRAND",
    name: "Food & Restaurants",
    longDefinition: "Commercial dining franchises, restaurant chains, packaged food brands, beverage makers, and consumer food producers.",
    shortDefinition: "Dining franchises, restaurant chains and packaged food brands.",
    keywords: ["mcdonalds","starbucks","coca-cola","kraft","budweiser","restaurant chain","beverage brand","fast food","food brand","brewery brand"]
  },
  "2J": {
    code: "2J",
    primitive: "BRAND",
    name: "Media & Broadcasting",
    longDefinition: "Television networks, news broadcasters, streaming platforms, cable channels, podcast networks, and publishing houses as commercial brand entities.",
    shortDefinition: "Television networks, news broadcasters and streaming platforms.",
    keywords: ["cnn","bbc","disney","netflix","iheartradio","ted","tv network","streaming platform","media brand","broadcast network","publishing house"]
  },
  "2K": {
    code: "2K",
    primitive: "BRAND",
    name: "Technology, Electronics & Digital Platforms",
    longDefinition: "Commercial consumer electronics marques, computing hardware manufacturers, semiconductor firms, consumer social networks, web platforms, and digital tech enterprises as corporate brand entities.",
    shortDefinition: "Consumer electronics marques and computing hardware manufacturers.",
    keywords: ["apple","samsung","google","meta","microsoft","playstation","xbox","tech brand","electronics company","social platform","web platform","device maker"]
  },
  "2L": {
    code: "2L",
    primitive: "BRAND",
    name: "Experiential & Entertainment Brands",
    longDefinition: "Commercial entertainment powerhouses, narrative IP houses, theme-park resort brands, animation studios, toy brands, and experiential leisure marks as brand entities.",
    shortDefinition: "Entertainment powerhouses, narrative IP houses and theme-park resort brands.",
    keywords: ["disney","universal studios","lego","hasbro","six flags","entertainment brand","theme park brand","toy brand","animation studio","studio brand"]
  },
  "2M": {
    code: "2M",
    primitive: "BRAND",
    name: "Beauty, Cosmetics & Personal Care Brands",
    longDefinition: "Commercial cosmetic brands, skincare houses, fragrance marques, beauty retailers, personal grooming companies, and hair-care brands as corporate brand entities.",
    shortDefinition: "Cosmetic brands, skincare houses and fragrance marques.",
    keywords: ["glossier","sephora","loreal","maybelline","dove","cosmetics brand","skincare label","beauty retailer","fragrance house","personal care brand"]
  },
  "2N": {
    code: "2N",
    primitive: "BRAND",
    name: "Home Goods & Housewares Brands",
    longDefinition: "Commercial home goods manufacturers, cookware labels, bedding and mattress brands, drinkware makers, home appliance marques, interior decor companies, and domestic lifestyle product enterprises as corporate brand entities.",
    shortDefinition: "Home goods manufacturers, cookware labels and bedding.",
    keywords: ["ikea","williams sonoma","casper","yeti","kitchenaid","cookware brand","bedding brand","home goods label","mattress brand","kitchenware company"]
  },
  "2O": {
    code: "2O",
    primitive: "BRAND",
    name: "Baby, Kids & Parenting Brands",
    longDefinition: "Commercial infant product manufacturers, baby food companies, nursery gear brands, developmental toy makers, children's apparel/gear marks, and pediatric care brands as corporate brand entities.",
    shortDefinition: "Infant product manufacturers, baby food companies and nursery gear brands.",
    keywords: ["pampers","fisher-price","graco","huggies","gerber","baby gear brand","nursery brand","baby food brand","diaper brand","kids product brand"]
  },
  "3A": {
    code: "3A",
    primitive: "MEDIA",
    name: "Literary & Published Works",
    longDefinition: "Written literary properties, published books, periodicals, print journalism, comic books, graphic novels, and text-based intellectual works.",
    shortDefinition: "Literary properties, published books and periodicals.",
    keywords: ["harry potter","the new york times","marvel comics","penguin books","time magazine","bestselling novel","published book","literary fiction","print magazine","biography"]
  },
  "3B": {
    code: "3B",
    primitive: "MEDIA",
    name: "Film & Television",
    longDefinition: "Narrative motion picture properties, broadcast television shows, streaming series, cinematic narrative universes, animated franchises, and transmedia screen properties.",
    shortDefinition: "Narrative motion picture properties and broadcast television shows.",
    keywords: ["star wars","marvel cinematic universe","game of thrones","the office","breaking bad","candyman","horror movie","movie franchise","television series","streaming series","tv show","media franchise"]
  },
  "3C": {
    code: "3C",
    primitive: "MEDIA",
    name: "Music",
    longDefinition: "Recorded audio catalogs, song rights libraries, master recordings, musical releases, and commercially owned audio IP.",
    shortDefinition: "Recorded audio catalogs, song rights libraries and master recordings.",
    keywords: ["thriller","abbey road","billboard hot 100","grammy award","atlantic records","song catalog","master recording","album release","music catalog","soundtrack catalog"]
  },
  "3E": {
    code: "3E",
    primitive: "MEDIA",
    name: "Video Games & Interactive",
    longDefinition: "Interactive entertainment properties, video game series, game universes, playable digital IP, and cross-platform interactive character franchises.",
    shortDefinition: "Interactive entertainment properties, video game series and game universes.",
    keywords: ["minecraft","fortnite","the legend of zelda","call of duty","pokemon","game franchise","gaming universe","video game ip","game series","gaming brand"]
  },
  "3F": {
    code: "3F",
    primitive: "MEDIA",
    name: "Digital & Emerging Media",
    longDefinition: "Internet-native media properties, podcasts, audio shows, YouTube channels, web series, streaming shows, and digital broadcast IP.",
    shortDefinition: "Internet-native media properties, podcasts and audio shows.",
    keywords: ["the joe rogan experience","mrbeast","serial","hot ones","the daily","podcast show","youtube channel","web series","streaming channel","digital broadcast"]
  },
  "3G": {
    code: "3G",
    primitive: "MEDIA",
    name: "Folklore, Myths & Urban Legends",
    longDefinition: "Traditional folklore, urban legends, mythologies, creepypastas, folk tales, internet lore, and un-published narrative legends as cultural story properties.",
    shortDefinition: "Traditional folklore, urban legends and mythologies.",
    keywords: ["bigfoot","chupacabra","la llorona","kraken","bermuda triangle","slender man","urban legend","creepypasta","folklore","mythology lore","local legend"]
  },
  "4A": {
    code: "4A",
    primitive: "ASSETS",
    name: "Finance & Equities",
    longDefinition: "Publicly traded stocks, government bonds, monetary instruments, mutual funds, annuities, and capital market debt/equity securities.",
    shortDefinition: "Publicly traded stocks, government bonds and monetary instruments.",
    keywords: ["debenture","portfolio","equity","bond","currency","annuity","liquidity","dividend","capital","securities"]
  },
  "4B": {
    code: "4B",
    primitive: "ASSETS",
    name: "Real Estate & Property",
    longDefinition: "Land parcels, residential holdings, commercial real estate, industrial developments, REITs, and physical real property rights.",
    shortDefinition: "Land parcels, residential holdings and commercial real estate.",
    keywords: ["property","acreage","freehold","premises","landlord","commercial","residential","estate","parcel","infrastructure"]
  },
  "4C": {
    code: "4C",
    primitive: "ASSETS",
    name: "Commodities & Physical Assets",
    longDefinition: "Physical raw commodities, precious metals, natural resources, equipment reserves, and tangible store-of-value material assets.",
    shortDefinition: "Raw commodities, precious metals and natural resources.",
    keywords: ["precious metals","gold bullions","raw commodities","crude oil reserves","timberland holdings","industrial metals","natural resources","grain futures","equipment fleet","tangible assets"]
  },
  "4D": {
    code: "4D",
    primitive: "ASSETS",
    name: "Alternative & Digital Holdings",
    longDefinition: "Cryptocurrencies, digital tokens, private equity funds, hedge fund shares, venture capital stakes, and decentralized financial holdings.",
    shortDefinition: "Cryptocurrencies, digital tokens and private equity funds.",
    keywords: ["cryptocurrency","blockchain assets","private equity","venture capital stake","hedge fund unit","token holdings","digital wallet asset","liquidity pool","alternative asset","staking yield"]
  },
  "4E": {
    code: "4E",
    primitive: "ASSETS",
    name: "Intellectual & Intangible Property",
    longDefinition: "Commercial patent rights, trademarks, proprietary brand equity, licensing rights, trade secrets, and intangible corporate valuations.",
    shortDefinition: "Patent rights, trademarks and proprietary brand equity.",
    keywords: ["patent rights","trademark portfolio","intellectual property","licensing rights","brand equity","trade secrets","copyright holdings","royalty stream","goodwill valuation","intangible asset"]
  },
  "4F": {
    code: "4F",
    primitive: "ASSETS",
    name: "Luxury & Collectible Assets",
    longDefinition: "High-value tangible collectibles, fine art, rare vintage wines, luxury timepieces, classic collector automobiles, jewelry, and alternative luxury store-of-value holdings.",
    shortDefinition: "High-value tangible collectibles, fine art and rare vintage wines.",
    keywords: ["fine art collection","vintage wine cellar","luxury timepiece","classic collector car","rare jewelry","blue chip art","haute horlogerie","investment spirits","rare coins","collectible valuation"]
  },
  "5A": {
    code: "5A",
    primitive: "MATTER",
    name: "Raw Earth Materials & Ores",
    longDefinition: "Unrefined geological minerals, mined ores, rocks, sediment, and raw terrestrial compounds extracted from the earth.",
    shortDefinition: "Unrefined geological minerals, mined ores and rocks.",
    keywords: ["granite","limestone","mineral","sediment","quartz","ore","clay","gravel","basalt","shale"]
  },
  "5B": {
    code: "5B",
    primitive: "MATTER",
    name: "Organic Substances & Biomass",
    longDefinition: "Biological materials derived from living organisms, raw plant fibers, animal products, and organic timber prior to manufacturing.",
    shortDefinition: "Biological materials derived from living organisms and raw plant fibers.",
    keywords: ["timber","cellulose","biomass","wool","cotton","hemp","foliage","leather","produce","vegetable"]
  },
  "5C": {
    code: "5C",
    primitive: "MATTER",
    name: "Base Chemical Elements & Compounds",
    longDefinition: "Pure elemental chemistry, molecular compounds, chemical agents, acids, bases, and reactive chemical substances.",
    shortDefinition: "Pure elemental chemistry, molecular compounds and chemical agents.",
    keywords: ["isotope","molecule","acid","polymer","catalyst","solvent","compound","hydroxide","oxide","alkali"]
  },
  "5D": {
    code: "5D",
    primitive: "MATTER",
    name: "High-Performance & Engineered Materials",
    longDefinition: "Synthesized alloys, composite materials, technical ceramics, nanomaterials, and advanced manufactured physical elements.",
    shortDefinition: "Synthesized alloys, composite materials and technical ceramics.",
    keywords: ["graphene","composite","alloy","fiberglass","titanium","ceramic","aerogel","kevlar","thermoplastic","nanomaterial"]
  },
  "5E": {
    code: "5E",
    primitive: "MATTER",
    name: "Non-Solid States & Atmospheric Phenomena",
    longDefinition: "Fluids, gaseous substances, plasma states, weather vapors, fog emissions, atmospheric gases, and non-rigid physical states.",
    shortDefinition: "Fluids, gaseous substances and plasma states.",
    keywords: ["plasma","gaseous state","fluid","liquid","gas","steam","humidity","fog","mist","vapor"]
  },
  "5F": {
    code: "5F",
    primitive: "MATTER",
    name: "Micro-Mass, Cellular & Quantum Particles",
    longDefinition: "Powders, microscopic biological spores, aerosols, airborne dust, subatomic scale particles, photons, and quantum matter.",
    shortDefinition: "Powders, microscopic biological spores and aerosols.",
    keywords: ["powder","spore","dust","particle","aerosol","photon","electron","quark","subatomic scale","boson"]
  },
  "7A": {
    code: "7A",
    primitive: "ERA",
    name: "Design & Aesthetic Movements",
    longDefinition: "Historic design styles, artistic periods, architectural aesthetics, and visual movement conventions.",
    shortDefinition: "Historic design styles, artistic periods and architectural aesthetics.",
    keywords: ["art deco","bauhaus","aesthetic","minimalism","gothic","baroque","modernist","brutalist","vintage","retro"]
  },
  "7B": {
    code: "7B",
    primitive: "ERA",
    name: "Historical Periods",
    longDefinition: "Human historical epochs, centuries, civilizational eras, political dynasties, and defined historical time periods.",
    shortDefinition: "Human historical epochs, centuries and civilizational eras.",
    keywords: ["renaissance","victorian","dynasty block","civilization","medieval","antiquity","century","dynasty","era","empire"]
  },
  "7C": {
    code: "7C",
    primitive: "ERA",
    name: "Geologic & Cosmological Time",
    longDefinition: "Prehistoric earth epochs, geologic time strata, cosmological ages, and deep planetary evolutionary timeframes.",
    shortDefinition: "Prehistoric earth epochs, geologic time strata and cosmological ages.",
    keywords: ["jurassic","ice age","epoch","geological","pleistocene","cambrian","millennium","fossil","crustaceous","prehistoric"]
  },
  "7D": {
    code: "7D",
    primitive: "ERA",
    name: "Speculative & Sci-Fi Timelines",
    longDefinition: "Fictional timelines, futuristic sci-fi horizons, mythic lore periods, and speculative world-building time settings.",
    shortDefinition: "Fictional timelines, futuristic sci-fi horizons and mythic lore periods.",
    keywords: ["sci-fi","fantasy","lore","speculative","cyberpunk","dystopian","timeline","mythology","fictional cosmos","steampunk"]
  },
  "7E": {
    code: "7E",
    primitive: "ERA",
    name: "Subcultures",
    longDefinition: "Digital-native micro-trends, viral online aesthetic waves, offline subcultural tribes, affinity cliques, and fandom communities.",
    shortDefinition: "Digital-native micro-trends and viral online aesthetic waves.",
    keywords: ["stan twitter","subculture","micro aesthetic","viral","fandom","punk culture","sneakerhead","goth subculture","clique","skate culture","hypebeast"]
  },
  "7F": {
    code: "7F",
    primitive: "ERA",
    name: "Experiential & Psychological Time Triggers",
    longDefinition: "Human life-stage milestones, generational memories, psychological retrospective anchors, and personal experiential time horizons.",
    shortDefinition: "Life stages, memories and milestones.",
    keywords: ["reminiscence","childhood","milestone","chapter","youth","adulthood","memory","generation","anniversary","midlife"]
  },
  "7G": {
    code: "7G",
    primitive: "ERA",
    name: "Technological & Socioeconomic Movements",
    longDefinition: "Civilizational movements defined by major technological transformations, industrial revolutions, economic paradigm shifts, and global infrastructural leaps.",
    shortDefinition: "Civilizational movements defined by major technological transformations.",
    keywords: ["industrial revolution","information age","atomic age","space age","machine age","digital revolution","gilded age","gilded era","post war boom","steampower era"]
  },
  "8A": {
    code: "8A",
    primitive: "THEORY",
    name: "Philosophies & Ideologies",
    longDefinition: "Systemized philosophical models, ethical frameworks, political ideologies, and formal systems of thought.",
    shortDefinition: "Systemized philosophical models, ethical frameworks and political ideologies.",
    keywords: ["existentialism","philosophy","ethics","ideology","marxism","stoicism","nihilism","dogma","theology","humanism"]
  },
  "8B": {
    code: "8B",
    primitive: "THEORY",
    name: "Legal & Law",
    longDefinition: "Jurisprudence principles, constitutional doctrines, legal rights theories, and abstract statutory frameworks.",
    shortDefinition: "Jurisprudence principles, constitutional doctrines and legal rights theories.",
    keywords: ["constitutional","doctrine","jurisprudence","sovereign","statutory","justice","rights principle","legality","charter","enforcement"]
  },
  "8C": {
    code: "8C",
    primitive: "THEORY",
    name: "Taxonomy & Classification",
    longDefinition: "Formal categorizing schemes, data ontologies, indexing grids, structural taxonomies, and hierarchical sorting theories.",
    shortDefinition: "Formal categorizing schemes, data ontologies and indexing grids.",
    keywords: ["taxonomy","index grid","classification","schema","hierarchy","calendar","nested","sorting","cataloging","ontology"]
  },
  "8D": {
    code: "8D",
    primitive: "THEORY",
    name: "Somatic, Emotional & Felt States",
    longDefinition: "Abstract emotional states, somatic body feelings, visceral internal sensations, and felt psychological conditions.",
    shortDefinition: "Abstract emotional states and somatic body feelings.",
    keywords: ["somatic","emotion","grief","euphoria","anxiety","sensation","comfort","feeling","melancholy","ache"]
  },
  "8E": {
    code: "8E",
    primitive: "THEORY",
    name: "Notation & Symbolic Codes",
    longDefinition: "Human-created symbolic alphabets, musical scores, numeric ciphers, cryptographic shorthand, and structured notation systems.",
    shortDefinition: "Human-created symbolic alphabets, musical scores and numeric ciphers.",
    keywords: ["notation","alphabet","symbolic","sheet music","numeral","cipher","phonetic","scripture","hieroglyph","braille"]
  },
  "8F": {
    code: "8F",
    primitive: "THEORY",
    name: "Aesthetics & Critical Theory",
    longDefinition: "Theoretical models for analyzing visual art, literary meaning, cultural signs, post-structural philosophy, and human interpretation of beauty.",
    shortDefinition: "Theoretical models for analyzing visual art and literary meaning.",
    keywords: ["semiotics","hermeneutics","critical theory","philosophical aesthetics","structuralism","post-structuralism","deconstruction","phenomenology","deconstructivism","cultural signs"]
  },
  "8G": {
    code: "8G",
    primitive: "THEORY",
    name: "Vernacular, Slang & Idioms",
    longDefinition: "Living spoken vernacular, internet slang, colloquialisms, idioms, meme catchphrases, regional dialects, and informal linguistic jargon.",
    shortDefinition: "Living spoken vernacular, internet slang and colloquialisms.",
    keywords: ["rizz","internet slang","vernacular","colloquialism","idiom","catchphrase","slang term","regional dialect","informal jargon","meme phrase","neologism"]
  },
  "9A": {
    code: "9A",
    primitive: "PERSONA",
    name: "High Skilled Labor",
    longDefinition: "Specialized human vocations, professional practitioners, technical crafts, and skilled labor trades.",
    shortDefinition: "Specialized human vocations, professional practitioners and technical crafts.",
    keywords: ["artisan","developer","engineer","chef","architect","physician","carpenter","vocation","profession","consultant"]
  },
  "9B": {
    code: "9B",
    primitive: "PERSONA",
    name: "Narrative & Character Archetypes",
    longDefinition: "Fictional characters, pop culture icons, story archetypes, mythological figures, and narrative role models across literature, screen, and folklore.",
    shortDefinition: "Fictional characters, pop culture icons and story archetypes.",
    keywords: ["archetype","protagonist","antagonist","fictional character","pop culture icon","mythological figure","villain","hero","avatar","sidekick"]
  },
  "9C": {
    code: "9C",
    primitive: "PERSONA",
    name: "Curators & Culture",
    longDefinition: "Cultural archivists, museum curators, tastemakers, institutional stewards, and preservation gatekeepers.",
    shortDefinition: "Cultural archivists, museum curators and tastemakers.",
    keywords: ["archivist","curator","tastemaker","museum","gallery","preservation","librarian","steward","arts administrator","connoisseur"]
  },
  "9F": {
    code: "9F",
    primitive: "PERSONA",
    name: "Entertainment & Performing Figures",
    longDefinition: "Stage and screen performers, traditional film actors, theatrical actors, and entertainment show-business figures.",
    shortDefinition: "Stage, screen performers and traditional film actors.",
    keywords: ["actor","performer","entertainer","on screen","cast member","thespian","screen actor","showbiz","filmography","broadway star"]
  },
  "9G": {
    code: "9G",
    primitive: "PERSONA",
    name: "Music & Recording Artists",
    longDefinition: "Vocalists, musicians, recording artists, band members, composers, and performing music figures.",
    shortDefinition: "Vocalists, musicians and recording artists.",
    keywords: ["musician","vocalist","songwriter","recording artist","front person","band member","singer","instrumentalist","chart topping","grammy"]
  },
  "9H": {
    code: "9H",
    primitive: "PERSONA",
    name: "Athletes & Sports",
    longDefinition: "Individual sports competitors, professional athletes, olympians, and competitive athletic figures.",
    shortDefinition: "Individual sports competitors, professional athletes and olympians.",
    keywords: ["athlete","competitor","sports person","olympian","all star","mvp","draft pick","pro career","medalist","team captain"]
  },
  "9I": {
    code: "9I",
    primitive: "PERSONA",
    name: "Business, Tech & Innovation Figures",
    longDefinition: "Corporate executives, startup founders, tech pioneers, venture investors, and commercial business leaders.",
    shortDefinition: "Corporate executives, startup founders and tech pioneers.",
    keywords: ["entrepreneur","founder","executive","innovator","ceo","business leader","tech pioneer","startup founder","investor","disruptor"]
  },
  "9J": {
    code: "9J",
    primitive: "PERSONA",
    name: "Politicians",
    longDefinition: "Elected political leaders, government officials, diplomats, legislators, and public service statesmen.",
    shortDefinition: "Elected political leaders, government officials and diplomats.",
    keywords: ["statesman","legislator","diplomat","public official","governance","elected","policy maker","cabinet","senator","head of state"]
  },
  "9K": {
    code: "9K",
    primitive: "PERSONA",
    name: "Activists & Advocacy",
    longDefinition: "Social reformers, political campaigners, humanitarians, community organizers, and grassroots movement leaders.",
    shortDefinition: "Social reformers, political campaigners and humanitarians.",
    keywords: ["advocate","campaigner","reformer","humanitarian","changemaker","movement leader","organizer","dissident","crusader","grassroots"]
  },
  "9N": {
    code: "9N",
    primitive: "PERSONA",
    name: "Scientific & Academic Figures",
    longDefinition: "Research scientists, university professors, academic scholars, laboratory researchers, and domain scholars.",
    shortDefinition: "Research scientists, university professors and academic scholars.",
    keywords: ["research scientist","university scholar","academic researcher","laboratory scientist","theoretical physicist","scholarly investigator","academic author","field scientist","domain expert","tenured professor"]
  },
  "9O": {
    code: "9O",
    primitive: "PERSONA",
    name: "Religious & Spiritual Figures",
    longDefinition: "Ordained clergy, spiritual masters, theologians, monastics, priests, and religious leadership figures.",
    shortDefinition: "Ordained clergy, spiritual masters and theologians.",
    keywords: ["spiritual leader","religious cleric","monk","theologian","priest","spiritual master","mystic figure","ordained minister","religious scholar","spiritual teacher"]
  },
  "9P": {
    code: "9P",
    primitive: "PERSONA",
    name: "Online Creators & Influencers",
    longDefinition: "Digital-native personalities, YouTubers, streamers, influencers, vloggers, podcast hosts, and social media figures as individual public personas.",
    shortDefinition: "Digital-native personalities, YouTubers and streamers.",
    keywords: ["youtuber","streamer","influencer","vlogger","content creator","podcaster","digital creator","social media star","gaming creator","online personality"]
  },
  "9Q": {
    code: "9Q",
    primitive: "PERSONA",
    name: "Authors & Literary Figures",
    longDefinition: "Novelists, poets, playwrights, essayists, and other individual writers recognized as literary authorial figures — distinct from their published works and from journalists or academic writers.",
    shortDefinition: "Novelists, poets and playwrights.",
    keywords: ["novelist","poet","playwright","essayist","literary author","wordsmith figure","storyteller","literary icon","classic author","literary voice"]
  },
  "9R": {
    code: "9R",
    primitive: "PERSONA",
    name: "Models & Fashion Personalities",
    longDefinition: "High-fashion models, supermodels, runway icons, commercial print models, fashion ambassadors, and style figures as individual public personas.",
    shortDefinition: "High-fashion models, supermodels and runway icons.",
    keywords: ["supermodel","runway model","fashion ambassador","haute couture model","editorial model","cover model","runway icon","fashion figure","model persona","style icon"]
  },
  "10A": {
    code: "10A",
    primitive: "EVENT",
    name: "Scheduled Experiences & Shows",
    longDefinition: "Ticketed, planned cultural performances, live theater shows, concerts, exhibitions, and spectacle events.",
    shortDefinition: "Ticketed, planned cultural performances and live theater shows.",
    keywords: ["gala event","broadway","concert","spectacle","theater","performance","exhibition","carnival","opera","gig"]
  },
  "10B": {
    code: "10B",
    primitive: "EVENT",
    name: "Gatherings & Celebrations",
    longDefinition: "Social celebrations, personal milestones, weddings, ceremonial rites, parties, and community gatherings.",
    shortDefinition: "Social celebrations, personal milestones and weddings.",
    keywords: ["wedding","celebration","birthday","ritual","ceremony","gala","banquet","reunion","party","festival"]
  },
  "10C": {
    code: "10C",
    primitive: "EVENT",
    name: "Operations & Mobilizations",
    longDefinition: "Large-scale organizational deployments, emergency mobilizations, volunteer campaigns, and coordinated missions.",
    shortDefinition: "Large-scale organizational deployments and emergency mobilizations.",
    keywords: ["mobilization","operation","volunteer","logistics","deployment","initiative","campaign","evacuation","mission","task force"]
  },
  "10E": {
    code: "10E",
    primitive: "EVENT",
    name: "Natural & Geological Events",
    longDefinition: "Acute geological or meteorological natural hazards, sudden earthquakes, storms, volcanic eruptions, and natural disasters.",
    shortDefinition: "Acute geological or meteorological natural hazards and sudden earthquakes.",
    keywords: ["thunderstorm","earthquake","disaster","avalanche","eruption","tremor","cyclone","blizzard","wildfire","deluge"]
  },
  "10F": {
    code: "10F",
    primitive: "EVENT",
    name: "Human-Caused Disasters & Pandemics",
    longDefinition: "Industrial accidents, environmental chemical spills, viral pandemics, and man-made public safety crises.",
    shortDefinition: "Industrial accidents, environmental chemical spills and viral pandemics.",
    keywords: ["industrial disaster","chemical spill","viral pandemic","nuclear fallout","oil spill","health crisis","environmental disaster","disease outbreak","toxic emergency","global pandemic"]
  },
  "10G": {
    code: "10G",
    primitive: "EVENT",
    name: "Geopolitical Conflicts, Wars & Revolutions",
    longDefinition: "Named international wars, historic military conflicts, political revolutions, civil unrest incidents, treaties, and socio-political historical crises.",
    shortDefinition: "Named international wars and historic military conflicts.",
    keywords: ["world war","civil war","revolution","historic conflict","geopolitical crisis","armed conflict","military campaign","peace treaty","historic siege","political rebellion"]
  },
  "11A": {
    code: "11A",
    primitive: "PURSUIT",
    name: "Competitive Sports & Athletics",
    longDefinition: "Practicing organized, athletic sports, participating in sports leagues, and active competitive athletic pursuits.",
    shortDefinition: "Practicing organized, athletic sports and participating in sports leagues.",
    keywords: ["athletic","tournament","championship","referee","league","stadium","match","scoring","olympics","team"]
  },
  "11B": {
    code: "11B",
    primitive: "PURSUIT",
    name: "Informal Recreational Activities",
    longDefinition: "Outdoor leisure, casual exercise, hiking, camping, non-competitive outdoor recreation, jogging, run clubs, and physical relaxation.",
    shortDefinition: "Outdoor leisure, casual exercise and hiking.",
    keywords: ["recreation","leisure","hiking","camping","swimming","surfing","jogging","run club","backpacker","outdoor"]
  },
  "11C": {
    code: "11C",
    primitive: "PURSUIT",
    name: "Crafts, Maker & Materials",
    longDefinition: "Manual crafting, woodworking, pottery, textile art, handcrafting, and physical maker pursuits.",
    shortDefinition: "Manual crafting, woodworking and pottery.",
    keywords: ["pottery","knitting","woodworking","painting","crafting","handcraft","quilting","sculpting","weaving","papercraft"]
  },
  "11D": {
    code: "11D",
    primitive: "PURSUIT",
    name: "Culinary & Beverage",
    longDefinition: "Home cooking, baking, mixology, home brewing, gastronomy practices, and culinary preparation hobbies.",
    shortDefinition: "Home cooking, baking and mixology.",
    keywords: ["gastronomy","baking","mixology","culinary","brewing","roasting","sommelier","grilling","confectionery","recipe"]
  },
  "11E": {
    code: "11E",
    primitive: "PURSUIT",
    name: "Devotional, Spiritual & Meditative Practices",
    longDefinition: "Regular prayer, meditation practices, spiritual devotionals, mindfulness, and religious ritual habits.",
    shortDefinition: "Regular prayer, meditation practices and spiritual devotionals.",
    keywords: ["meditation","liturgy","prayer","ritualism","worship","mindfulness","pilgrimage","fasting","devotional","sacrament"]
  },
  "11F": {
    code: "11F",
    primitive: "PURSUIT",
    name: "Performing Arts & Instrumentation",
    longDefinition: "Playing musical instruments, theater acting practice, dance training, and live performance rehearsal habits.",
    shortDefinition: "Playing musical instruments, theater acting practice and dance training.",
    keywords: ["instrument practice","theatrical acting","dance performance","orchestral play","stage performance","vocal training","rehearsal practice","musical instrumentation","ballet dance","acting craft"]
  },
  "11G": {
    code: "11G",
    primitive: "PURSUIT",
    name: "Collecting",
    longDefinition: "Collecting physical memorabilia, trading cards, antiquities, stamps, and curating personal artifact collections.",
    shortDefinition: "Collecting physical memorabilia, trading cards and antiquities.",
    keywords: ["numismatics","memorabilia","antiquities","philately","curating","scrapbooking","collection","archiving","trading cards","hoarding"]
  },
  "11H": {
    code: "11H",
    primitive: "PURSUIT",
    name: "Gardening",
    longDefinition: "Home gardening, plant cultivation, landscape design, greenhouse care, and amateur botanical pursuits.",
    shortDefinition: "Home gardening, plant cultivation and landscape design.",
    keywords: ["gardening","botany","horticulture","landscaping","cultivation","greenhouse","planting","pruning","harvest","foliage design"]
  },
  "11I": {
    code: "11I",
    primitive: "PURSUIT",
    name: "Games",
    longDefinition: "Playing non-digital strategy board games, chess, competitive card games, poker, and tabletop tactics.",
    shortDefinition: "Playing non-digital strategy board games, chess and competitive card games.",
    keywords: ["strategy game","grandmaster play","board game","card game","chess match","poker tournament","bracket play","checkmate","bluff strategy","tabletop tactics"]
  },
  "11J": {
    code: "11J",
    primitive: "PURSUIT",
    name: "Media Appreciation",
    longDefinition: "Watching movies, tracking film franchises, television bingeing, cinema appreciation, and film critique habits.",
    shortDefinition: "Watching movies, tracking film franchises and television bingeing.",
    keywords: ["cinephile","movie watching","film streaming","franchise tracking","pop culture","movie reviews","film marathon","television watching","box office","screen time"]
  },
  "11K": {
    code: "11K",
    primitive: "PURSUIT",
    name: "Languages",
    longDefinition: "Learning foreign languages, vocabulary study, linguistics reading, and self-educational study pursuits.",
    shortDefinition: "Learning foreign languages, vocabulary study and linguistics reading.",
    keywords: ["linguistics","polyglot","book reading","studying","self education","vocabulary study","language fluency","nonfiction reading","coursework","tutorial"]
  },
  "11L": {
    code: "11L",
    primitive: "PURSUIT",
    name: "Music Fan",
    longDefinition: "Audiophile music listening, playlist curating, tracking discographies, and dedicated music listening habits.",
    shortDefinition: "Audiophile music listening, playlist curating and tracking discographies.",
    keywords: ["audiophile","discography","music listening","playlist creation","album listening","audio track","music genre","audio playback","auditory pursuit","setlist tracking"]
  },
  "11M": {
    code: "11M",
    primitive: "PURSUIT",
    name: "Video Gamer",
    longDefinition: "Playing video games, single-player campaigns, console gaming, PC gaming, and casual digital gameplay habits.",
    shortDefinition: "Playing video games, single-player campaigns and console gaming.",
    keywords: ["video game","single player","narrative game","questline","open world","gamer","playstation","xbox","gameplay","leveling"]
  },
  "11N": {
    code: "11N",
    primitive: "PURSUIT",
    name: "Writing",
    longDefinition: "Keeping personal journals, creative fiction writing, poetry composition, blogging, and memoir writing.",
    shortDefinition: "Keeping personal journals, creative fiction writing and poetry composition.",
    keywords: ["journaling","poetry","fiction writing","blogging","memoir writing","short story","wordsmith","story craft","prose","diarist"]
  },
  "11O": {
    code: "11O",
    primitive: "PURSUIT",
    name: "Beauty & Personal Care",
    longDefinition: "Daily skincare routines, cosmetics applications, hair styling habits, personal grooming, and aesthetic self-care.",
    shortDefinition: "Daily skincare routines, cosmetics applications and hair styling habits.",
    keywords: ["skincare routine","makeup art","beauty practice","cosmetics routine","hair styling","grooming practice","facial care","beauty regime","personal grooming","dermatology care"]
  },
  "11P": {
    code: "11P",
    primitive: "PURSUIT",
    name: "Family, Parenting & Relationships",
    longDefinition: "Active child-rearing, family life management, relationship nurturing, and domestic household parenting habits.",
    shortDefinition: "Active child-rearing, family life management and relationship nurturing.",
    keywords: ["parenting practice","family life","child rearing","relationship care","parental guidance","family bonding","marital care","household parenting","kinship practice","family nurture"]
  },
  "11Q": {
    code: "11Q",
    primitive: "PURSUIT",
    name: "Personal Finance",
    longDefinition: "Personal budgeting, wealth building habits, side-hustle management, frugal living, and debt payoff practices.",
    shortDefinition: "Personal budgeting, wealth building habits and side-hustle management.",
    keywords: ["budget tracking","personal investing","wealth building","financial planning","side hustle","frugal living","saving goals","entrepreneur practice","debt payoff","money management"]
  },
  "11R": {
    code: "11R",
    primitive: "PURSUIT",
    name: "Content Creation",
    longDefinition: "Creating digital video content, vlogging, live-streaming content creation, and online social video production practices.",
    shortDefinition: "Creating digital video content, vlogging and live-streaming content creation.",
    keywords: ["content creation","youtuber vlog","live streaming","video creation","vlogging practice","digital influencer","content filming","social video","online streaming","creator workflow"]
  },
  "11S": {
    code: "11S",
    primitive: "PURSUIT",
    name: "Pets & Animal Care",
    longDefinition: "Household pet ownership, animal care, canine training, agility, grooming, and animal welfare practices.",
    shortDefinition: "Household pet ownership, animal care and canine training.",
    keywords: ["pet care","dog training","domestic pet","house cat","companion dog","canine agility","pet grooming","veterinary care","animal rescue","feline care"]
  },
  "11T": {
    code: "11T",
    primitive: "PURSUIT",
    name: "Holistic Health & Wellness",
    longDefinition: "Daily fitness workouts, nutrition tracking, meal prepping, holistic health habits, and physical wellness practices.",
    shortDefinition: "Daily fitness workouts, nutrition tracking and meal prepping.",
    keywords: ["workout","nutrition tracking","fitness goals","meal prep","habit tracking","wellness routine","strength training","cardio","self improvement practice","body goals"]
  },
  "11BB": {
    code: "11BB",
    primitive: "PURSUIT",
    name: "Cars",
    longDefinition: "Tuning personal cars, auto restoration hobbies, track-day driving, vehicle detailing, and car enthusiast practices.",
    shortDefinition: "Tuning personal cars, auto restoration hobbies and track-day driving.",
    keywords: ["car tuning","auto restoration","track day","car enthusiast","automotive hobby","garage build","vehicle detailing","motorcycle culture","classic car","driving enthusiast"]
  },
  "11CC": {
    code: "11CC",
    primitive: "PURSUIT",
    name: "Home & Renovations",
    longDefinition: "Home repair work, furniture restoration, interior DIY styling, handyman projects, and home renovation practices.",
    shortDefinition: "Home repair work, furniture restoration and interior DIY styling.",
    keywords: ["home repair","diy woodworking","interior styling","home improvement","furniture restoration","room makeover","handyman craft","fixer upper","home renovation","diy repair"]
  },
  "11EE": {
    code: "11EE",
    primitive: "PURSUIT",
    name: "Biological & Botanical Health Practices",
    longDefinition: "Herbal remedies, botanical supplement regimens, biological signaling therapies, natural health protocols, and biophilic wellness practices.",
    shortDefinition: "Herbal remedies and botanical supplement regimens.",
    keywords: ["botanical remedy","herbal health","plant medicine","biological signaling","natural protocol","herbal supplement","biohacking","phytonutrient","tincture practice","botanical therapy"]
  },
  "12A": {
    code: "12A",
    primitive: "FIELD",
    name: "Natural, Physical & Life Sciences",
    longDefinition: "Empirical laws, fundamental physical principles, chemical structures, cellular biology, and biological systems at the cellular, molecular, and organismal levels.",
    shortDefinition: "Empirical laws, fundamental physical principles and chemical structures.",
    keywords: ["physics degree","university","physics","biology","chemistry","thermodynamics","quantum theory","genetics","biochemistry","relativity","organic chemistry","cellular biology"]
  },
  "12B": {
    code: "12B",
    primitive: "FIELD",
    name: "Cognitive & Behavioral Sciences",
    longDefinition: "Theoretical and academic study of human cognition, mental processes, social behavior, and psychological frameworks—from consciousness and cognitive models to sociology, anthropology, and political science.",
    shortDefinition: "Human cognition, mental processes and social behavior.",
    keywords: ["psychology","sociology","cognitive model","behavioral economics","consciousness theory","anthropology","political science","psychoanalysis","social studies","gestalt theory"]
  },
  "12C": {
    code: "12C",
    primitive: "FIELD",
    name: "Formal, Mathematical & Systems Sciences",
    longDefinition: "Pure and applied mathematics, formal logic sciences, mathematical proofs, and abstract systems theories of complexity, feedback, and information.",
    shortDefinition: "Pure, applied mathematics and formal logic sciences.",
    keywords: ["geometry","proof","computer science","systems theory","statistics","calculus","complexity science","algebra","data science","game theory"]
  },
  "12D": {
    code: "12D",
    primitive: "FIELD",
    name: "Humanities & Cultural Studies",
    longDefinition: "Academic fields studying human culture, history, philosophy, literary criticism, art history, religious studies, and classics.",
    shortDefinition: "Fields studying human culture, history and philosophy.",
    keywords: ["history discipline","philosophy field","literary studies","art history","cultural studies","linguistics field","religious studies","classics discipline","ethnography field","comparative literature"]
  },
  "12E": {
    code: "12E",
    primitive: "FIELD",
    name: "Applied & Professional Fields",
    longDefinition: "Professional academic fields focused on practical application, including clinical medicine, healthcare practice, engineering, law, education, and architecture.",
    shortDefinition: "Professional academic fields focused on practical application.",
    keywords: ["medical field","clinical care","patient treatment","engineering discipline","legal discipline","business discipline","architecture field","journalism study","education discipline","public policy"]
  },
  "12F": {
    code: "12F",
    primitive: "FIELD",
    name: "History & Military Studies",
    longDefinition: "Academic research, historical analysis, military science, strategic history, civilizational study, historic battles, and turning-point military incidents.",
    shortDefinition: "Research, historical analysis and military science.",
    keywords: ["military history","historical research","historiography","historic battle","military historiography","military strategy","battlefield event","ancient history","civilizational study","historical analysis"]
  },
  "12G": {
    code: "12G",
    primitive: "FIELD",
    name: "Governance, Policy & Agencies",
    longDefinition: "Administrative protocols, regulatory filings, bureaucratic processes, civil administrative mechanics, state policy bodies, and government-funded scientific, space, or research agencies.",
    shortDefinition: "Administrative protocols, regulatory filings and bureaucratic processes.",
    keywords: ["compliance","filing","protocol","regulation","bureaucracy","audit","civil filing","regulatory body","space agency","government agency"]
  },
  "12H": {
    code: "12H",
    primitive: "FIELD",
    name: "Education & Pedagogy",
    longDefinition: "Academic studies in instructional theory, curriculum design, learning science, educational administration, and pedagogical research.",
    shortDefinition: "Studies in instructional theory, curriculum design and learning science.",
    keywords: ["pedagogy","curriculum design","learning sciences","educational theory","instructional technology","special education","educational psychology","literacy studies","higher education","formative assessment"]
  },
  "12I": {
    code: "12I",
    primitive: "FIELD",
    name: "Environmental & Earth Sciences",
    longDefinition: "Scientific disciplines studying planetary systems, atmospheric dynamics, geological structures, oceanic processes, climatology, and macro environmental conservation.",
    shortDefinition: "Scientific disciplines studying planetary systems and atmospheric dynamics.",
    keywords: ["climatology","meteorology","oceanography","geology","hydrology","environmental science","earth system","soil science","volcanology","paleoclimatology"]
  },
  "12J": {
    code: "12J",
    primitive: "FIELD",
    name: "Agricultural & Food Sciences",
    longDefinition: "Scientific and technical domains studying crop cultivation, soil management, agronomy, animal husbandry, and food production technology.",
    shortDefinition: "Scientific, technical domains studying crop cultivation and soil management.",
    keywords: ["agronomy","animal husbandry","veterinary medicine","crop science","horticulture science","forestry","soil chemistry","food science","aquaculture","agricultural economics"]
  },
  "12K": {
    code: "12K",
    primitive: "FIELD",
    name: "Communication & Journalism Studies",
    longDefinition: "Academic research studying mass communication, journalism ethics, media theory, rhetoric, public relations, and information dissemination.",
    shortDefinition: "Research studying mass communication, journalism ethics and media theory.",
    keywords: ["mass communication","journalism studies","media theory","public relations research","rhetoric","strategic communication","broadcasting studies","digital journalism","media ethics","communication research"]
  },
  "12L": {
    code: "12L",
    primitive: "FIELD",
    name: "Economic Concepts & Indicators",
    longDefinition: "Macroeconomic phenomena, measurable financial indicators, labor market conditions, and economic cycle concepts — distinct from tradable financial instruments (ASSETS 4A) and the academic discipline of economics itself (FIELD 12E).",
    shortDefinition: "Macroeconomic phenomena and measurable financial indicators.",
    keywords: ["inflation","recession","GDP","unemployment rate","interest rate","trade deficit","supply chain","economic growth","wage stagnation","market cycle"]
  },
  "13A": {
    code: "13A",
    primitive: "TECHNOLOGY",
    name: "Software, Code & Frameworks",
    longDefinition: "Executable software instructions, source code, programmatic algorithms, codebases, and computational logic frameworks.",
    shortDefinition: "Executable software instructions, source code and programmatic algorithms.",
    keywords: ["compiler","algorithm","script","codebase","program","engine","framework","syntax","api","library"]
  },
  "13B": {
    code: "13B",
    primitive: "TECHNOLOGY",
    name: "Consumer Electronics & Personal Computing",
    longDefinition: "Physical consumer electronics, personal computing devices, hardware specs, peripherals, operating systems, and consumer gadget tech.",
    shortDefinition: "Consumer electronics, personal computing devices and hardware specs.",
    keywords: ["consumer electronics","operating system","personal computer","smartphone hardware","tablet device","wearable tech","display hardware","computing specs","gadget tech","hardware component"]
  },
  "13C": {
    code: "13C",
    primitive: "TECHNOLOGY",
    name: "Artificial Intelligence & Autonomous Systems",
    longDefinition: "Machine learning models, artificial intelligence architectures, autonomous agents, neural networks, and robotic intelligence.",
    shortDefinition: "Machine learning models and artificial intelligence architectures.",
    keywords: ["machine learning","neural network","ai model","autonomous agent","deep learning","large language model","computer vision","synthetic intelligence","ai pipeline","inference engine"]
  },
  "13D": {
    code: "13D",
    primitive: "TECHNOLOGY",
    name: "Infrastructure, Cloud & Cybersecurity",
    longDefinition: "Cloud computing infrastructure, network architecture, database systems, cybersecurity protocols, and server administration.",
    shortDefinition: "Cloud computing infrastructure, network architecture and database systems.",
    keywords: ["cloud server","cybersecurity","database engine","network protocol","devops","containerization","encryption","firewall","distributed system","backend infrastructure"]
  },
  "13E": {
    code: "13E",
    primitive: "TECHNOLOGY",
    name: "Hardware, Microelectronics & Robotics",
    longDefinition: "Physical circuit architecture, microprocessors, embedded systems, custom silicon, sensor hardware, autonomous robotics, automated drones, and robotic mechanics.",
    shortDefinition: "Circuit architecture, microprocessors and embedded systems.",
    keywords: ["microprocessor","circuit board","semiconductor","embedded system","robotics","autonomous robot","automated drone","humanoid robot","silicon chip","microcontroller"]
  },
  "13F": {
    code: "13F",
    primitive: "TECHNOLOGY",
    name: "Web, Mobile & Platform Engineering",
    longDefinition: "Frontend and backend web architectures, mobile application frameworks, API integrations, and developer ecosystem platforms.",
    shortDefinition: "Frontend, backend web architectures and mobile application frameworks.",
    keywords: ["web app","mobile framework","frontend","backend","rest api","fullstack","microservice","ui framework","web engine","developer platform"]
  },
  "13G": {
    code: "13G",
    primitive: "TECHNOLOGY",
    name: "Digital Assets",
    longDefinition: "Blockchain-native holdings, digital tokens, crypto assets, virtual wallet addresses, and decentralized ledger properties.",
    shortDefinition: "Blockchain-native holdings, digital tokens and crypto assets.",
    keywords: ["blockchain","nft","domain name","wallet","ledger","token","address","smart contract","crypto asset","minting"]
  },
  "13H": {
    code: "13H",
    primitive: "TECHNOLOGY",
    name: "Hobbyist Technology",
    longDefinition: "DIY electronics tinkering, custom PC building, hardware modding, circuit tinkering, and maker tech projects.",
    shortDefinition: "DIY electronics tinkering, custom PC building and hardware modding.",
    keywords: ["hardware modding","electronics tinkering","diy computing","maker hardware","circuit building","raspberry pi","custom pc","retro tinkering","hardware project","tech hobbyist"]
  },
  "13I": {
    code: "13I",
    primitive: "TECHNOLOGY",
    name: "Systemic Workflows & Digital Operations",
    longDefinition: "Automated system routines, data pipelines, operational triggers, webhooks, and digital workflow execution steps.",
    shortDefinition: "Automated system routines, data pipelines and operational triggers.",
    keywords: ["automation","pipeline","trigger","workflow","integration","webhook","routine","endpoint","cron job","job batch"]
  },
};
