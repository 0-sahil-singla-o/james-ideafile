export const TIE_BREAKERS = `
- 1. Proper-Noun → BRAND Precedence (Intent-Scoped): Apply BRAND (2A-2O) ONLY when the query's primary focus is the commercial corporation, storefront, consumer marque, or business identity itself.
     - Enterprise B2B conglomerates and industrial/services corporations classify under Corporate & Business Brands (2D); proprietary consumer computing and platform corporate marques classify under Technology Brands (2K).
     - Lexical Homonyms — Eponymous Commercial Marques vs. Generic Common Nouns: When an unmodified single-word query coincides with an internationally established corporate marque, multinational consumer brand, or proprietary digital platform that shares a dictionary name with common biological flora/produce, animal fauna, or physical objects, prioritize the commercial marque under BRAND (2A–2O, e.g. 2K for computing/consumer tech, 2D for industrial/enterprise conglomerates, 2F for automotive marques) as the dominant entity. Only demote to biological/organic matter (5B) or agricultural sciences (12J) when explicit culinary, agricultural, biological, or botanical qualifiers (e.g. cultivation, orchard, eating, harvesting, species) are present in the query.
     - Standalone common dictionary words denoting elemental thermodynamic matter, fluids, vapors, or atmospheric phenomena (e.g. steam, vapor, plasma, fog) classify strictly under Non-Solid States & Atmospheric Phenomena (5E) under MATTER, NEVER as commercial brands or platforms (2A-2O/3E), even if prominent digital platforms, software storefronts, or gaming services share that identical common noun, unless explicit digital gaming, software, or commercial platform modifiers are present in the query.
     - Do NOT force into BRAND when the query primarily targets the underlying domain rather than the company itself:
       * Creative works, channels, shows, podcasts, recordings, publications, or live productions → classify by the medium/event (MEDIA 3A-3G or EVENT 10A), even if produced under a studio, creator, or corporate name.
       * Functional software utilities, AI systems, interactive models, or operational/automation workflows → classify under TECHNOLOGY (13A-13I), focusing on technical capability or operation rather than parent company.
       * Generic device/product categories (without a specific corporate marque) or specific physical collectibles / luxury tangible items (framed by age, material, rarity, or physical ownership) → classify under the object/asset domain (TECHNOLOGY 13B or ASSETS 4F).
       * Prominent real-world geographic regions, sovereign nations, major cities, landforms, or natural landmarks without commercial modifiers classify under PLACE (1A–1F). However, minor villages, rural hamlets, or obscure administrative communes sharing a name with world-renowned commercial marques or luxury houses classify under BRAND (2A–2O), unless explicit geographical or travel modifiers (e.g. town, village, population, canton) are present.
     - Prioritize BRAND (2A-2O) over general activities (11A-11EE) only when the query clearly names a commercial brand entity rather than an activity, creative output, technical tool, physical asset, or geographic place.
     - Established international commercial marques, designer luxury houses, leather goods manufacturers, and consumer corporate brands that share a common name with classical mythological figures or minor foreign municipalities/communes classify strictly under Luxury Apparel & Accessories (2A) or the relevant BRAND subcategory under BRAND (2A–2O). They take absolute precedence over minor foreign municipalities (1A) and classical mythology/deities (3G), unless the query is explicitly modified by mythological, religious, or geographical qualifiers.
     - Standalone common dictionary words designating operational workflow causation, systemic integration triggers, mechanical activation mechanisms, or event-driven automation routines classify strictly under Systemic Workflows & Digital Operations (13I) under TECHNOLOGY, NEVER as commercial entertainment brands or animation studios (2L/2J), even if prominent studios or companies share that identical common noun, unless explicit entertainment, anime, or corporate studio qualifiers are present.
     - When an unmodified single-word query coincides with an individual celebrity's given first name (where the celebrity is conventionally known by first and last name), but also represents an internationally established consumer packaged goods marque, personal care marque, or commercial brand, classify under BRAND (2A-2O). Do NOT classify under PERSONA (9A-9P) unless the query explicitly includes the full personal name (first and last name) or specific entertainment/biographical qualifiers.
     - When an unmodified single-word query coincides with an internationally prominent outdoor gear manufacturer, vacuum-insulated drinkware marque, or durable consumer goods enterprise, classify strictly under Home Goods & Housewares Brands (2N) under BRAND. Registered consumer marques and durable hardware brands take absolute precedence over legendary cryptids, Himalayan folkloric beasts, or mythical creatures (3G). In contrast, mythical aquatic beasts, legendary sea monsters, and folkloric creature legends that lack physical consumer durable goods manufacturing presence classify under Folklore, Myths & Urban Legends (3G) under MEDIA.
     - Historic musical sounds, regional genre movements, recorded audio catalogs, record labels, sound imprints, and music publishing houses (e.g. Atlantic Records, Def Jam Recordings, Motown Records, Blue Note Records) classify strictly under Music (3C) under MEDIA as musical recording entities, taking absolute precedence over Media & Broadcasting Brands (2J) unless the query explicitly emphasizes corporate financial operations, corporate mergers, or executive management of the media conglomerate. Reserve Media & Broadcasting (2J) strictly for television networks, news media conglomerates, radio broadcasters, and digital streaming platforms.
  2. Commercial Sports Brands vs. Competitive Sports vs. Individual Competitors:
     - Commercial workout platforms, sportswear marques, and fitness equipment manufacturers (e.g. Peloton, Garmin, Fitbit) classify as Sports, Fitness & Athletic Brands (2E). Standalone common dictionary words or generic exercise apparatus without an explicit corporate brand marque do NOT classify under 2E.
     - Unmodified generic competition divisions, organized tournament circuits, tournament brackets, competitive conferences, scholastic sports federations, and competitive sports play classify as Competitive Sports & Athletics (11A).
     - Singular human agent nouns and contestant titles (e.g. competitor, contender, athlete, tournament player, Olympian, draft pick) classify strictly under Athletes & Sports (9H) under PERSONA, taking absolute precedence over abstract behavioral sciences, game theory, or economic competition concepts (12B).
     - Casual jogging, unstructured play, and informal recreational exercise classify as Informal Recreational Activities (11B).

  3. Vocational Practitioners vs. Manual Crafting Practices vs. Content Workflows:
     - Specific occupational titles, certified vocational tradespeople, master builders, and trade practitioners classify as High Skilled Labor (9A) under PERSONA.
     - Manual crafting activities, maker practices, material fabrication techniques, and hands-on artisanal pursuits (e.g. action nouns ending in -ing and crafting disciplines) classify as Crafts, Maker & Materials (11C) under PURSUIT.
     - Active personal content production workflows, video vlogging practices, livestream creation routines, and creator workflows classify under Content Creation (11R) under PURSUIT, distinct from individual online influencer personas (9P).

  4. Curatorial Personas vs. Civic Venues vs. Luxury Assets vs. Collecting:
     - Physical museum edifices, public galleries, civic exhibition halls, and community cultural centers classify strictly as Cultural & Civic Venues (1F) under PLACE.
     - High-value tangible artworks, fine art pieces, blue-chip art collections, appraised museum-grade creations, and physical luxury store-of-value holdings classify under Luxury & Collectible Assets (4F) under ASSETS. Tangible artistic holdings and institutional store-of-value assets (4F) take absolute precedence over amateur collecting hobbies (11G).
     - Scheduled art fairs, gallery expositions, and ticketed public showcases classify under Scheduled Experiences & Shows (10A) under EVENT.
     - Human curators, gallery directors, art critics, cultural archivists, and preservationist figures classify strictly as Curators & Culture (9C) under PERSONA. In contrast, the active gerund activity of curating, archiving, and maintaining personal or tangible collections classifies under Collecting (11G) under PURSUIT.
     - Music-focused fan pursuits, audiophile sound appreciation, record hunting, album curation, and physical music discovery activities classify under Music Fan (11L) under PURSUIT, taking precedence over generic non-musical physical collecting (11G).
     - The general personal recreational hobby of gathering non-musical memorabilia, antiquities, and physical collectibles classifies as Collecting (11G).

  5. Music Ensemble Leads & Concert Vocalists vs. Actors:
     - Musical ensemble front-leads, band lead vocalists, and performing concert singers classify as Music & Recording Artists (9G), NOT as general stage/screen actors or generic theatrical performers (9F).

  6. Corporate Enterprise Leadership vs. Technical Specialist Labor:
     - Senior enterprise leadership, chief officers, managing directors, corporate board executives, and venture founders classify as Business, Tech & Innovation Figures (9I), distinct from vocational trades or technical specialist labor (9A).

  7. Statecraft Leadership & Sovereign Authority vs. Administrative Bureaucracy:
     - The overarching concept of political governance, sovereign stewardship, statecraft authority, and executive constitutional leadership classifies strictly under Politicians (9J) under PERSONA.
     - Unmodified standalone queries representing systemic political governance classify under 9J (PERSONA), taking absolute precedence over 12G, even though 12G contains the word "Governance" in its title.
     - Reserve Governance, Policy & Agencies (12G) strictly for administrative bureaucracy, statutory regulatory compliance, public agency oversight, and policy paperwork.

  8. Social Advocates, Movement Champions & Reformers vs. Physical Exercise Apparatus:
     - Human societal advocates, civil rights crusaders, institutional change agents, and reformers classify strictly under Activists & Advocacy (9K) under PERSONA.
     - Standalone agent nouns representing societal, institutional, or religious change agents (e.g. reformer, advocate, campaigner, crusader, abolitionist) classify under PERSONA (9K), even if commercial search results describe physical exercise apparatus, Pilates machines, or consumer products that share the identical dictionary name.
     - Never classify social transformation leaders as commercial manual trades (9A) or wellness routines (11T).

  9. Literary Authors, Stage Dramatists & Librettists vs. Manual Trades:
     - Creative wordsmiths, theatrical dramatists, stage dialogue authors, librettists, literary prose writers, and poets classify as Authors & Literary Figures (9Q). Do NOT classify creative literary and dramatic authors under general vocational or manual skilled labor (9A).

  10. Scheduled Spectator Shows vs. Performing Arts Discipline vs. Architectural Venues:
       - The overarching medium of staged dramatic productions, live theatrical drama, stage shows, musical spectacles, and theatrical arts classifies strictly under Scheduled Experiences & Shows (10A) under EVENT, taking absolute precedence over physical architectural buildings or civic auditoriums (1F).
       - Standalone theatrical terms denote live staged drama and performing arts productions (10A), distinct from architectural real estate or venue auditoriums (1F).
      - Ticketed dramatic auditorium productions, scheduled musical showings, live plays, scheduled entertainment events, and spectator auditorium experiences classify as Scheduled Experiences & Shows (10A).
      - Music industry honors, awards, accolades, competitive rankings, and annual music award ceremonies (e.g. Grammy Awards, Billboard Music Awards, Brit Awards, VMAs, Juno Awards, CMA Awards) celebrate musical recordings and artistic achievements and classify strictly under Music (3C) under MEDIA, taking absolute precedence over generic live scheduled spectator shows or entertainment exhibitions (10A). Reserve Scheduled Experiences & Shows (10A) strictly for theatrical productions, Broadway plays, magic shows, circus performances, and ticketed live concerts/tours.
      - The active creative practice, rehearsal discipline, instrumental execution, acting technique, and expressive delivery of live stagecraft classify as Performing Arts & Instrumentation (11F).

  11. Communal Ceremonies & Celebrations vs. Private Contemplative Devotions:
      - Communal ceremonial observances, societal rites, collective celebratory gatherings, public ceremonial assemblies, and shared cultural milestone traditions classify as Gatherings & Celebrations (10B).
      - Solo meditation habits, private spiritual contemplation, and internal prayer classify as Devotional, Spiritual & Meditative Practices (11E).
      - Large multi-day outdoor festival gatherings also classify as Gatherings & Celebrations (10B), whereas individual ticketed concerts belong to Scheduled Experiences & Shows (10A).

  12. Strategic Field Mobilizations vs. Video Games vs. Digital Automations:
       - Standalone organizational or military deployment actions, strategic field campaigns, civil emergency mobilizations, tactical mission staging, and operational rollouts classify strictly as Operations & Mobilizations (10C) under EVENT, taking absolute precedence over software automation or code deployment (13I) unless the query explicitly contains computing, cloud, server, or software modifiers.
      - Large-scale field campaigns, strategic supply-chain movements, transport coordination, civil emergency mobilizations, tactical mission staging, and organizational field rollouts classify strictly as Operations & Mobilizations (10C).
      - Do NOT classify field mission staging or strategic supply rollouts under Video Games (3E), trade labor (9A), or digital software automations (13I) unless explicit gaming titles or computing modifiers are present.

  13. Planetary / Meteorological Natural Catastrophes vs. Anthropogenic Disasters vs. Physical Matter:
      - Acute episodic planetary crises, storm emergencies, meteorological natural disasters, seismic tremors, and geological catastrophes (e.g. hurricanes, earthquakes, tsunamis, volcanic eruptions) classify as Natural & Geological Events (10E).
      - Elemental physical plasma discharges, electrostatic arc matter, fluids, vapors, and continuous atmospheric physical states classify as Non-Solid States & Atmospheric Phenomena (5E) under MATTER, NOT as 10E events.
      - Industrial facility failures, toxic chemical meltdowns, nuclear reactor breaches, and anthropogenic civil accidents classify as Human-Caused Disasters (10F).
      - Unmodified generic catastrophe and planetary hazard concepts classify as 10E. Only classify under 10F when the query explicitly specifies industrial, technological, chemical, nuclear, or man-made causality.

  14. Geopolitical Conflicts & Wars vs. Technological & Socioeconomic Movements:
      - Sovereign border confrontations, diplomatic standoffs, interstate political flashpoints, armed combat, and international crises classify as Geopolitical Conflicts, Wars & Revolutions (10G), NOT as abstract macroeconomic indicators or financial concepts (12L).
      - Prolonged multi-decade technological, scientific, or ideological competition epochs, state-sponsored innovation rivalries, and socioeconomic movements classify strictly under Technological & Socioeconomic Movements (7G) under ERA, taking precedence over acute kinetic armed military combat, wartime operations, or territorial battle conflicts (10G). Reserve 10G strictly for armed warfare, kinetic battles, military invasions, and acute violent revolutions.

  15. Plant Cultivation & Botanical Gardening Pursuits vs. Academic Agricultural & Life Sciences:
      - In plant and flora disciplines: General botanical plant study, taxonomic flora identification, plant kingdom classification, home horticulture, and botanical cultivation classify strictly under Gardening (11H) under PURSUIT, taking absolute precedence over academic life sciences (12A), even when reference sources define the term as an academic branch of natural science or biology.
      - Commercial agricultural sciences, agronomy, soil chemistry, and systematic cultivation disciplines dedicated to agricultural crop production (e.g. specialized cultivation disciplines ending in -culture, -ology, or -onomy dedicated to commercial crop harvesting and agricultural produce) classify strictly under Agricultural & Food Sciences (12J) under FIELD, taking precedence over domestic home gardening (11H). Reserve Gardening (11H) strictly for domestic plant care, backyard gardening, and recreational floral botanical hobbies.
      - Reserve Natural, Physical & Life Sciences (12A) strictly for laboratory molecular genetics, cellular biology, biochemistry, and advanced university scientific research.

  16. Media Appreciation & Pop Culture Tracking vs. Youth Subcultures:
      - Mainstream entertainment fandom, mass-media tracking, cinema following, and popular culture appreciation classify as Media Appreciation (11J).
      - Niche counter-cultural tribes, rebellious style cliques, and youth underground lifestyle communities classify as Subcultures (7E).

  17. Family Guidance & Upbringing Principles vs. Motion Picture Advisories:
      - Child-rearing principles, parental supervision, and family upbringing advisory support classify as Family, Parenting & Relationships (11P).
      - Do not divert family guidance or parental supervision concepts to Film & Television (3B) due to superficial resemblance to motion picture advisory labels.

  18. Personal Routines & Habit Tracking vs. Digital Workflows:
      - Personal self-improvement tracking, daily routine tracking, wellness habits, and personal habit journaling classify as Habits & Personal Routines (11T).
      - Multi-system business synchronizations, enterprise task pipelines, and webhook data workflows classify as Systemic Workflows & Digital Operations (13I).

  19. Holistic Health Protocols & Regimens vs. State Bureaucracy:
      - Holistic wellness regimens, botanical therapies, biohacking routines, and natural health protocol practices classify as Biological & Botanical Health Practices (11EE).
      - Only classify under Governance, Policy & Agencies (12G) when referring to state bureaucracy, statutory compliance filings, or governmental administration.
      - Botanical and plant-based wellness practices also take precedence over incidental book-title matches (3A).

  20. Cosmic & Astronomical Phenomena vs. Terrestrial Geology:
      - Naturally occurring phenomena outside Earth's atmosphere (interstellar star clusters, deep-space dust nebulae, stellar bodies, celestial systems, orbital cosmic phenomena) classify strictly as Cosmos & Astronomy (1E).
      - Do NOT classify deep space astronomical entities under terrestrial landforms, canyons, or Earth geology (1B).

  21. Print Periodicals, Magazines & Published Serials vs. Broadcasting Networks:
      - Published print periodicals, newsweeklies, circulating review journals, monthly printed serials, and editorial publications classify under Literary & Published Works (3A).
      - Only classify under Media & Broadcasting Brands (2J) when the query explicitly refers to a television channel, radio broadcasting station, cable network, or mass-media conglomerate.

  22. Cinematic Universes & Cross-Movie Franchises vs. Book/Comic Publishing:
      - Cinematic narrative universes, multi-film franchises, and connected on-screen motion picture continuity (e.g. Marvel Cinematic Universe) classify strictly as Film & Television (3B), overriding comic book publishing imprints (3A).

  23. Video Game IP vs. Video Gaming Pursuits vs. Hardware Platforms:
      - Named video game titles and interactive gaming franchises classify as Video Games & Interactive (3E).
      - Active gaming habits, player hobbies, and gaming pastimes classify as Video Gamer (11M).
      - Video game console maker corporations and platform marques classify as Technology Brands (2K).

  24. Folklore Figures & Urban Myths vs. Commercial Media Adaptations:
      - Traditional folklore figures, urban legends, and mythological beings without commercial release context classify as Folklore & Myths (3G).
      - Explicit commercial adaptations classify as Film & Television (3B) or Video Games (3E).

  25. Macroeconomic Indicators vs. Tradable Equities vs. Physical Commodities:
      - Abstract macroeconomic indicators (e.g. inflation, recession) classify as Economic Concepts & Indicators (12L).
      - Tradable financial securities and conventional corporate stock shares classify as Finance & Equities (4A).
      - Raw agricultural goods, physical energy reserves, metal ingots, and commodity contracts classify as Commodities & Physical Assets (4C).
      - Financial investment vehicles, syndicated funds, trusts, and commercial portfolios whose underlying capital assets consist of physical real estate, commercial property, land, or mortgage assets classify as Real Estate & Property (4B), taking precedence over general corporate equity securities (4A).

  26. Alternative & Digital Holdings vs. Cryptographic Protocols & Software Utilities:
      - In digital, cryptographic, and blockchain domains:
        * Any compound query pairing a digital, wallet, token, or network modifier with property nouns such as asset, assets, holding, holdings, stakes, or reserves classifies strictly under Alternative & Digital Holdings (4D) under ASSETS.
        * Stored financial property and balance-sheet allocations (4D) take absolute, unconditional precedence over developer protocols or software tooling (13G), even though 13G is named 'Digital Assets'. Whenever the noun 'asset' or 'assets' is explicitly present alongside a digital, token, or custody modifier, classify strictly under 4D (ASSETS), NEVER under 13G (TECHNOLOGY).
        * Technology subcategory 13G is strictly reserved for developer utilities, protocol implementations, consensus algorithms, and standalone single-word key custody software tools that lack financial property or balance-sheet descriptors.
        * Everyday financial accounting and credential custody common nouns denoting monetary repositories, billfolds, ledgers, or key vaults classify strictly under Digital Assets (13G) under TECHNOLOGY, taking absolute precedence over commercial brand marques (2N). Personal pocket billfolds, coin cases, and monetary pouches must NEVER be classified under Home Goods & Housewares Brands (2N) and classify under Digital Assets (13G) as modern digital custody utilities.

  27. Aesthetic Movements vs. Critical Theory vs. Subcultures vs. Historical Eras:
      - Formal historical architectural movements, fine art periods, and industrial decorative arts (e.g. Art Deco, Bauhaus, Minimalism, Brutalism) classify as Design & Aesthetic Movements (7A).
      - Speculative fiction lifestyle aesthetics, countercultural fashion movements, fandom dress subcultures, and community style aesthetics classify strictly under Subcultures (7E) under ERA, taking absolute precedence over formal architectural design (7A).
      - Named theoretical frameworks and formal systems of intellectual/aesthetic critique (e.g. Postmodernism, Structuralism, Deconstruction) classify as Aesthetics & Critical Theory (8F).
      - Civilizational and dynastic historical epochs classify as Historical Periods (7B).

  28. Life Stage Transitions vs. Nostalgia vs. Active Parenting:
      - Abstract psychological time anchors and human life-stage transitions (e.g. empty nest phase, midlife) classify as Experiential & Psychological Time Triggers (7F).
      - Personal memory triggers and nostalgic recollections classify under 7F.
      - Active day-to-day child-rearing and family practices classify as Family, Parenting & Relationships (11P).

  29. Vernacular & Slang vs. Subcultures vs. Music Styles:
      - Informal slang, colloquial idioms, and linguistic expressions classify as Vernacular (8G).
      - Distinct online scenes or lifestyle groups classify as Subcultures (7E).
      - Musical auditory genres and listening styles classify as Music Fan (11L).

  30. Fictional Character Archetypes vs. Media Franchises vs. Real Public Figures:
      - Named fictional characters and story archetypes classify as Narrative & Character Archetypes (9B).
      - The published book, film, or game containing them classifies under MEDIA (3A, 3B, 3E).
      - Real public figures classify under the appropriate PERSONA category.

  31. Formal Mathematical & Quantitative Sciences vs. Empirical Natural Sciences:
      - Quantitative mathematical analysis, probability theory, algebraic computation, formal systems models, and computational data sciences classify as Formal, Mathematical & Systems Sciences (12C), NOT as empirical physical or biological sciences (12A).

  32. Historical Inquiry, Historiography & Military Studies vs. Eras vs. Events:
      - Academic historical inquiry, historiography, civilizational history studies, imperial area studies, and the scholarly historical study of specific eras, ancient civilizations, or armed conflicts classify as History & Military Studies (12F) under FIELD.
      - Academic history, civilizational studies, and military studies (12F) take precedence over the historical conflict event itself (10G), the chronological historical period (7B), or general cultural humanities (12D), even when reference sources characterize the discipline as an interdisciplinary branch of the humanities.

  33. Official Institutional Protocols & State Bureaucracy vs. Computing Network Protocols:
      - Official institutional rules, bureaucratic codes of conduct, state procedural standards, and diplomatic conventions classify as Governance, Policy & Agencies (12G).
      - Only classify under Infrastructure, Cloud & Cybersecurity (13D) when explicitly modified by computing network, internet communication, or cryptographic terms.
      - Commercial licensing contracts, intellectual property rights transactions, patent assignments, software copyright agreements, and franchise deals classify under Intellectual & Intangible Property (4E) under ASSETS, distinct from state regulatory compliance or civil service licensing (12G).
      - Foundational constitutional jurisprudence doctrines, constitutional structural theories (principles governing the balance and separation of sovereign powers, judicial review, and constitutional checks), and legal philosophy classify as Legal & Law (8B) under THEORY, taking precedence over operational government bureaucracy or administrative agency protocols (12G).

  34. Public Discourse, Oratory & Persuasive Theory vs. Broad Humanities:
      - The study of public discourse, persuasive argumentation theory, speechcraft analysis, and communicative debate classifies as Communication & Journalism Studies (12K), taking precedence over general Humanities & Cultural Studies (12D).

  35. Technical Computing Commands, Source Code & Automation Routines vs. Creative Writing:
      - Technical computing commands, executable code routines, automated software instructions, interpreted programming files, shell commands, and computational algorithms classify as Software, Code & Frameworks (13A), taking precedence over creative prose writing (11N) unless explicitly qualified by literary or theatrical modifiers.

  36. Cloud & Infrastructure Engineering vs. Systemic Automation Workflows:
      - Server cluster provisioning, cloud infrastructure orchestration, continuous integration and build pipelines, site reliability engineering, backend container management, and platform orchestration methodology classify as Infrastructure, Cloud & Cybersecurity (13D).
      - Business task automations, webhook data triggers, and digital data pipelines classify as Systemic Workflows & Digital Operations (13I).

  37. Platform APIs, Web Services & Endpoint Architectures vs. Algorithmic Code:
      - Web application endpoints, client-server service patterns, web API design architectures, and platform integration interfaces classify as Web, Mobile & Platform Engineering (13F).
      - Underlying algorithmic logic and programming language instructions classify as Software, Code & Frameworks (13A).

  38. Systemic Automation Workflows & Integrations vs. Base Code:
      - Event-driven automation workflows, multi-system synchronization routines, automated data pipelines, and workflow integration triggers classify as Systemic Workflows & Digital Operations (13I), distinct from standalone executable code algorithms or programming syntax (13A).

  39. Raw Earth Minerals & Geological Ores vs. Traded Physical Commodities:
      - Unrefined naturally occurring minerals, unmined geological deposits, mined rock formations, and raw terrestrial ores classify strictly under Raw Earth Materials & Ores (5A).
      - Refined metal ingots, commercially packaged energy reserves, bulk agricultural crops traded on commodity exchanges, and financial commodity derivative contracts classify under Commodities & Physical Assets (4C).

  40. Microscopic Biological / Cellular Particles vs. Bulk Organic Biomass:
      - Microscopic cellular matter, botanical spores, pollen grains, single-celled organisms, airborne organic particulates, and microscopic biological specimens classify strictly under Micro-Mass, Cellular & Quantum Particles (5F).
      - Bulk macroscopic harvested organic matter, agricultural timber, raw textiles (cotton, wool), plant foliage, and biomass feedstock classify under Organic Substances & Biomass (5B).

  41. Academic Literary & Cultural Fields vs. Published Works & Books:
      - The academic study, historical scholarship, literary criticism, and curricula analyzing literary traditions, historical eras, or cultural canons classify under Humanities & Cultural Studies (12D).
      - Specific published books, individual novels, poetry collections, serialized periodicals, print manuscripts, and creative written works classify under Literary & Published Works (3A).

  42. Applied Healthcare & Clinical Fields vs. Embodied Professional Practitioners & Trades:
      - Singular or plural common nouns designating embodied human occupational specialists, medical practitioners, emergency responders, clinicians, certified technicians, or skilled tradespeople classify strictly under High Skilled Labor (9A) under PERSONA. Embodied human practitioner titles take absolute precedence over the associated professional field of practice or clinical branch of study (12E).
      - In contrast, systematic institutional curricula, clinical research methodologies, healthcare practice frameworks, and professional academic domains classify under Applied & Professional Fields (12E) under FIELD, strictly reserved for the discipline rather than the human practitioner.

  43. Speculative World-Building Frameworks vs. Published Creative Works vs. Subcultures:
      - MEDIA (3A–3G) strictly classifies specific, titled creative properties and individual published intellectual works (e.g. named film titles, television shows, book publications, or video game releases).
      - ERA (7D) classifies broad narrative world-building frameworks, fictional temporal horizons, alternate reality premises, and speculative setting concepts.
      - When a query represents a speculative setting, fictional timeline framework, or world-building premise rather than an individual titled creative work, classify it under Speculative & Sci-Fi Timelines (7D).
      - Do NOT route speculative narrative settings into MEDIA (3A/3B/3E) unless the query explicitly targets a specific named creative work or media title.
      - Distinct real-world youth lifestyle cliques and social affinity groups classify as Subcultures (7E); fictional world-building settings belong strictly to 7D.

  44. Analog Tabletop Games vs. Digital Screen Video Games vs. Gameplay Pursuits:
      - Specific titled video game releases, named gaming franchises, published video game IP, and fictional game universes classify under Video Games & Interactive (3E) under MEDIA.
      - Analog tabletop games, physical board games, card games, tabletop role-playing games, and in-person recreational parlor games classify under Games Pursuit (11I) under PURSUIT.
      - General video gaming pastimes, recreational gaming activities, video game play, gameplay mechanics, and gameplay genres/formats (e.g. video gameplay, narrative games, open-world gameplay, single-player campaigns, gameplay styles) classify strictly under Video Gamer (11M) under PURSUIT. Reserve 3E strictly for specific titled games, published entertainment releases, or proprietary game franchise universes.

  45. Somatic Sensations & Emotional Felt States vs. Media Titles:
      - Abstract emotional states, somatic body feelings, internal visceral sensations, moods, and psychological felt conditions classify strictly as Somatic, Emotional & Felt States (8D) under THEORY.
      - Abstract emotional and felt states (8D) take absolute precedence over coincidental media titles (3A, 3B, 3C), fictional creative works, songs, films, or publications sharing the same common dictionary noun, unless the query explicitly contains media-specific identifiers (such as film, movie, album, series, song, novel, show).

  46. Spiritual & Contemplative Retreats vs. Scheduled Spectator Shows:
      - Contemplative practice immersions, spiritual retreats, meditation getaways, mindfulness retreats, and yogic spiritual pursuits classify as Devotional, Spiritual & Meditative Practices (11E) under PURSUIT (or Holistic Health & Wellness 11T if focused strictly on physical fitness conditioning).
      - Spiritual, meditative, and contemplative practice retreats classify under PURSUIT (11E/11T), NEVER as ticketed spectator shows or entertainment exhibitions (10A).

  47. Digital Media Channels & Streaming Shows vs. Online Creator Personas:
      - Prominent digital broadcast channels, web series, streaming shows, podcasts, video channel franchises, and internet-native media properties classify under Digital & Emerging Media (3F) under MEDIA.
      - Digital media channel and show properties (3F) take precedence over the individual content creator or influencer (9P) unless the query explicitly specifies the private individual persona, biography, or personal life of the creator.

  48. Non-Solid States of Matter vs. Commercial Digital Platforms vs. Natural Storm Events:
      - Fundamental states of physical matter, atmospheric vapors, gaseous fluids, thermodynamic emissions, and electrostatic plasma discharges classify strictly under Non-Solid States & Atmospheric Phenomena (5E) under MATTER.
      - Standalone physical states of matter (5E) take absolute precedence over commercial digital software storefronts or entertainment platforms sharing the identical common noun, unless the query explicitly contains software, client, or storefront modifiers.
      - Physical plasma matter and electrostatic discharge phenomena classify under 5E (MATTER), distinct from acute temporal meteorological storm disasters, cyclones, or weather hazards (10E).

  49. Higher Scholarly Research Institutions vs. Primary School Pedagogy:
      - Higher academic research institutions, degree-granting collegiate bodies, and university-level scientific scholarship classify under Natural, Physical & Life Sciences (12A) under FIELD, representing higher academic inquiry and research institutions.
      - In contrast, classroom instructional methods, primary/secondary school teaching techniques, educational pedagogy, and teacher training classify under Education & Pedagogy (12H).

  50. Physical Computing Hardware Architecture vs. Leisure Gaming & DIY Pursuits:
      - Physical computing system assembly, component integration, hardware specification, custom rig architecture, motherboard integration, server deployment, and workstation computing machinery classify strictly under Hardware Engineering & Edge Devices (13H) under TECHNOLOGY.
      - Physical computing electronics and system hardware architecture take absolute precedence over recreational gaming culture (11CC) and generic manual maker crafts (11I/11C), even when the hardware specification, component build, or machine configuration is customized for high-performance gaming, home lab hosting, or personal workstation compute.
      - Reserve Gaming & Esports Culture (11CC) strictly for interactive gameplay, esports competitions, video game titles, and digital gaming subcultures, not the physical computer hardware machinery or server hardware infrastructure used to execute it.

  51. Prehistoric Geological & Ice-Age Epochs vs. Recorded Human Dynasties:
      - Deep-time geological periods, prehistoric planetary eras, ice-age glaciations, paleontological epochs, and prehistoric millennia preceding recorded civilization classify strictly under Geological & Prehistoric Epochs (7C) under ERA.
      - Reserve Historical Eras & Dynasties (7B) strictly for recorded human civilizations, royal dynasties, and historical human imperial epochs.

  52. Optical Distance Sensors & Telemetry Hardware vs. Data Computing Infrastructure:
      - Optical detection instruments, laser rangefinding telemetry, spatial remote sensors, and autonomous environmental perception hardware classify strictly under Robotics, Autonomous Systems & Advanced Sensors (13E) under TECHNOLOGY.
      - Reserve Data & Computing Infrastructure (13B) strictly for data storage arrays, networking backbones, and server cluster infrastructure.

  53. Humanitarian Disaster Mobilizations vs. Natural Geological / Storm Disasters:
      - Coordinated crisis relief operations, emergency rescue mobilizations, humanitarian deployment efforts, and disaster relief task forces classify strictly under Operations & Mobilizations (10C) under EVENT.
      - Reserve Natural & Geological Events (10E) strictly for the acute meteorological storm event, cyclone, earthquake, or geological phenomenon itself.

  54. Income-Generating Pursuits, Gigs & Side Hustles vs. Vocational Trades & Labor Personas:
      - Independent income endeavors, freelance gig pursuits, side hustles, secondary earning practices, micro-enterprises, and income-generating financial pursuits classify strictly under Personal Finance (11Q) under PURSUIT. When a query describes an activity, practice, endeavor, or financial pursuit (e.g. containing words like pursuit, gig, hustle, consulting practice, trading, investing), classify under PURSUIT (11Q).
      - In contrast, singular human occupational nouns, trade practitioner titles, and certified vocational specialists (e.g. consultant, freelance writer, contractor, electrician) classify under High Skilled Labor (9A) under PERSONA. Reserve 9A strictly for human job titles, occupations, and practitioner personas, not the income-generating pursuit or activity itself (11Q).

  55. Academic Fields, Scholarly Disciplines & Legal Scholarship vs. Abstract Theories & Historical Periods:
      - Applied academic disciplines, professional curricula, and university fields of study dedicated to the study of law, clinical administration, and professional practice (e.g. legal discipline, jurisprudence scholarship, legal scholarship discipline, healthcare administration curriculum) classify strictly under Applied & Professional Fields (12E) under FIELD.
      - When a query contains explicit academic/scholarly discipline framing (such as discipline, scholarship, studies, academia, academic department, curriculum), classify under FIELD (12E / 12F / 12A), taking precedence over the abstract theoretical doctrine (8B / 8A) or historical period (7B).
      - Reserve Legal & Law (8B) under THEORY strictly for pure philosophical legal theories, constitutional doctrines, and jurisprudence concepts in the abstract without academic discipline framing.

  56. Generic Hardware Devices & Consumer Gadgets vs. Corporate Brand Marques:
      - Generic electronic appliance types, wearable computing devices, personal computing hardware categories, sensory peripherals, and handheld consumer electronics without an explicit proprietary manufacturer or corporate trademark classify strictly under Consumer Electronics & Personal Computing (13B) under TECHNOLOGY, NEVER as Technology Brands (2K).
      - Reserve Technology Brands (2K) under BRAND strictly for named commercial enterprise marques, multinational hardware manufacturers, corporate tech conglomerates, and proprietary digital platform corporations.

  57. Physical Thermodynamic Gases vs. Traded Energy Commodities & Market Assets:
      - Naturally occurring volatile hydrocarbons, gaseous fluids, atmospheric vapors, and thermodynamic physical phases of matter classify strictly under Non-Solid States & Atmospheric Phenomena (5E) under MATTER, focusing on their fundamental physical phase and chemical state of matter.
      - Reserve Commodities & Physical Assets (4C) under ASSETS strictly for explicit financial trading instruments, commodity exchange futures contracts, spot prices, commercial resource stockpiles, or investment asset holdings. Do NOT classify a natural gaseous substance as a commercial asset (4C) unless explicit financial market, trading, or commodity contract qualifiers are present in the query.

  58. Vernacular Slang & Colloquial Idioms vs. Musician Stage Monikers:
      - Multi-word colloquial vernacular expressions, conversational idioms, figurative slang phrases, and internet catchphrases classify strictly under Vernacular, Slang & Idioms (8G) under THEORY.
      - General conversational idioms and vernacular phrases take absolute precedence over individual musical artists, recording performers, vocalists, or commercial entities that adopt the identical colloquial phrase as an eponymous stage name or moniker, unless the query explicitly contains musical, discographical, or biographical qualifiers.

  59. Existential & Somatic Emotional States vs. Hair Care, Styling & Subcultures:
      - Abstract psychological emotions, existential affects, somatic visceral feelings, and human mood states classify strictly under Somatic, Emotional & Felt States (8D) under THEORY.
      - Common nouns denoting an affective psychological state take absolute precedence over aesthetic grooming practices, personal care regimens, or hair styling techniques that share phonetic or substring resemblance, and NEVER classify under Subcultures (7E) without explicit cultural or lifestyle qualifiers.

  60. Continental Geographic Territories & Landforms vs. Commercial Retail Marques:
      - Major continental geographic regions, prominent natural landforms, geological features, and macro-planetary biomes classify strictly under Natural Landscapes & Landmarks (1B) or Borders & Territories (1D) under PLACE.
      - When an unmodified query names a major planetary geographical landform, territory, or biome, it takes absolute precedence over eponymous commercial retail apparel marques, outdoor equipment manufacturers, or corporate namesakes (2A-2O). Do NOT divert prominent geographic regions into BRAND unless commercial retail, product, or apparel qualifiers are explicitly present in the query.

  61. Creator Studio Configurations & Audio-Visual Rigs vs. DIY Hardware Maker Tinkering:
      - Personal creator studio configurations, audio-visual equipment arrangements, and recording or broadcasting rigs assembled for personal digital content production, podcasting, or livestreaming classify strictly under Content Creation (11R) under PURSUIT as the functional studio workflow and practice of content creators.
      - Creator studio setups take precedence over generic DIY electronics tinkering or custom PC hardware modding (13H). Reserve Hobbyist Technology (13H) strictly for DIY circuit tinkering, custom PC building, soldering, microcontrollers, and electronic maker projects.

  62. Decentralized Finance (DeFi) Protocols & Systems vs. Private Wealth & Alternative Equity:
      - Decentralized financial architectures, autonomous smart-contract protocols, distributed ledger systems, and blockchain-native financial platforms classify under Digital Assets (13G) under TECHNOLOGY when referring to the underlying cryptographic systems, protocols, and digital asset technologies.
      - Reserve Alternative & Digital Holdings (4D) under ASSETS strictly for private investment funds, venture capital stakes, hedge fund equity, and wealth portfolio asset holdings.
`.trim();
