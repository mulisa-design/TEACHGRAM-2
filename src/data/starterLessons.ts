import type {
  ConceptDropStory,
  EducatorItem,
  LessonItem,
} from '../types/teachgram';

export const STARTER_EDUCATORS: EducatorItem[] = [
  {
    uid: 'edu_elena_optics',
    displayName: 'Dr. Elena Vance',
    handle: 'elena_optics',
    discipline: 'Physics',
    bio: 'Experimental photonics lecturer sharing benchtop demonstrations on wave optics, interference, and refraction.',
    avatarInitials: 'EV',
    lessonsCount: 14,
    isCommunity: false,
  },
  {
    uid: 'edu_marcus_botany',
    displayName: 'Prof. Marcus Thorne',
    handle: 'thorne_botany',
    discipline: 'Biology',
    bio: 'Plant physiologist illustrating vascular hydraulics, stomatal regulation, and cellular transport.',
    avatarInitials: 'MT',
    lessonsCount: 19,
    isCommunity: false,
  },
  {
    uid: 'edu_clara_euclid',
    displayName: 'Clara Lindqvist',
    handle: 'clara_euclid',
    discipline: 'Mathematics',
    bio: 'Pure geometry instructor focusing on compass-and-straightedge proofs, ratios, and classical constructions.',
    avatarInitials: 'CL',
    lessonsCount: 22,
    isCommunity: false,
  },
  {
    uid: 'edu_kenji_kiln',
    displayName: 'Kenji Takahashi',
    handle: 'kenji_kiln',
    discipline: 'Chemistry',
    bio: 'Materials chemist teaching silicate glaze thermodynamics, transition metal oxides, and kiln atmospheres.',
    avatarInitials: 'KT',
    lessonsCount: 11,
    isCommunity: false,
  },
  {
    uid: 'edu_nadia_vaults',
    displayName: 'Prof. Nadia Al-Mansoor',
    handle: 'nadia_vaults',
    discipline: 'Architecture',
    bio: 'Structural historian breaking down masonry load paths, ribbed vaults, and equilibrium geometry.',
    avatarInitials: 'NA',
    lessonsCount: 16,
    isCommunity: false,
  },
  {
    uid: 'edu_devon_algorithms',
    displayName: 'Devon Brooks',
    handle: 'devon_algorithms',
    discipline: 'Computer Science',
    bio: 'CS educator creating visual step-throughs for search trees, graph traversals, and complexity bounds.',
    avatarInitials: 'DB',
    lessonsCount: 27,
    isCommunity: false,
  },
];

export const STARTER_STORIES: ConceptDropStory[] = [
  {
    id: 'story_optics',
    educatorName: 'Dr. Elena Vance',
    educatorHandle: 'elena_optics',
    avatarInitials: 'EV',
    discipline: 'Physics',
    theme: 'slate',
    cards: [
      {
        kicker: '60-Second Drop · Physics',
        headline: 'Why blue bends more than red in crown glass',
        detail:
          'Shorter wavelengths interact more strongly with bound electrons in glass, raising the refractive index n for violet light relative to red.',
        formula: 'n(400 nm) ≈ 1.531  >  n(700 nm) ≈ 1.513',
      },
      {
        kicker: 'Benchtop Tip',
        headline: 'Two prisms can recombine white light',
        detail:
          'Place an inverted second prism right behind the dispersed beam and all wavelengths exit parallel again as a single white ray.',
      },
    ],
  },
  {
    id: 'story_botany',
    educatorName: 'Prof. Marcus Thorne',
    educatorHandle: 'thorne_botany',
    avatarInitials: 'MT',
    discipline: 'Biology',
    theme: 'emerald',
    cards: [
      {
        kicker: '60-Second Drop · Biology',
        headline: 'Trees pull water upward — they do not push it',
        detail:
          'Evaporation at leaf stomata creates negative tension that pulls an unbroken hydrogen-bonded water column through dead xylem vessels.',
        formula: 'Ψ_leaf = -1.5 MPa  →  Ψ_soil = -0.3 MPa',
      },
    ],
  },
  {
    id: 'story_math',
    educatorName: 'Clara Lindqvist',
    educatorHandle: 'clara_euclid',
    avatarInitials: 'CL',
    discipline: 'Mathematics',
    theme: 'amber',
    cards: [
      {
        kicker: '60-Second Drop · Mathematics',
        headline: 'The only positive number equal to 1 + 1/φ',
        detail:
          'Take a segment where the ratio of whole to larger part equals larger to smaller. Solving x = 1 + 1/x yields the Golden Ratio φ.',
        formula: 'φ = (1 + √5) / 2 ≈ 1.61803',
      },
    ],
  },
  {
    id: 'story_chem',
    educatorName: 'Kenji Takahashi',
    educatorHandle: 'kenji_kiln',
    avatarInitials: 'KT',
    discipline: 'Chemistry',
    theme: 'cobalt',
    cards: [
      {
        kicker: '60-Second Drop · Chemistry',
        headline: 'One element, two wildly different ceramic colors',
        detail:
          'Iron oxide turns celadon jade green in an oxygen-starved reduction kiln (Fe2+), but warm amber-brown in oxidation (Fe3+).',
        formula: '2 Fe₂O₃ + CO  →  4 FeO + CO₂',
      },
    ],
  },
  {
    id: 'story_arch',
    educatorName: 'Prof. Nadia Al-Mansoor',
    educatorHandle: 'nadia_vaults',
    avatarInitials: 'NA',
    discipline: 'Architecture',
    theme: 'stone',
    cards: [
      {
        kicker: '60-Second Drop · Architecture',
        headline: 'Pointed arches halve outward wall thrust',
        detail:
          'Compared to semicircular Roman arches, Gothic pointed profiles direct weight more vertically, letting cathedrals open walls for tall glass.',
      },
    ],
  },
  {
    id: 'story_cs',
    educatorName: 'Devon Brooks',
    educatorHandle: 'devon_algorithms',
    avatarInitials: 'DB',
    discipline: 'Computer Science',
    theme: 'slate',
    cards: [
      {
        kicker: '60-Second Drop · Computer Science',
        headline: 'Avoid integer overflow in midpoint math',
        detail:
          'Writing (low + high) / 2 can overflow 32-bit integers on massive arrays. Subtract first so the intermediate sum stays bounded.',
        formula: 'mid = low + Math.floor((high - low) / 2)',
      },
    ],
  },
];

export const STARTER_LESSONS: LessonItem[] = [
  {
    id: 'starter_optics_prism',
    source: 'starter',
    authorId: 'edu_elena_optics',
    authorName: 'Dr. Elena Vance',
    authorHandle: 'elena_optics',
    authorDiscipline: 'Physics',
    authorInitials: 'EV',
    title: "Why Glass Splits White Light: Snell's Law & Chromatic Dispersion",
    caption:
      'A triangular prism does not add color to sunlight—it separates frequencies that were already traveling together. Because shorter blue waves travel slightly slower in glass than red waves, each wavelength refracts at its own angle.',
    discipline: 'Physics',
    subtopic: 'Wave Optics',
    durationMinutes: 3,
    visibility: 'published',
    visualTheme: 'slate',
    imageUrl: '/src/assets/images/lesson_optics_prism_1797493810511.jpg',
    imageAlt:
      'Triangular glass prism refracting sunlight into a visible spectrum on a dark slate workbench beside brass calipers and chalk equations',
    slides: [
      {
        heading: '1. Wavelength-Dependent Speed',
        body: 'In vacuum, all colors move at c. Inside crown glass, oscillating electric fields interact more strongly with violet light (400 nm) than red light (700 nm), giving violet a higher refractive index.',
        formula: 'v(λ) = c / n(λ)',
      },
      {
        heading: '2. Double Refraction Geometry',
        body: 'At the entry face, Snell’s Law bends violet closer to the normal. At the slanted exit face, the prism geometry amplifies that angular spread instead of canceling it out.',
        formula: 'n₁ · sin(θ₁) = n₂(λ) · sin(θ₂)',
      },
      {
        heading: '3. Everyday Consequence',
        body: 'Every camera lens suffers tiny chromatic aberration for the exact same reason—modern apochromatic lenses pair two glass types with opposite dispersion to refocus RGB together.',
        formula: 'Δθ ≈ (n_blue - n_red) · A',
      },
    ],
    quizQuestion:
      'Which color of visible light bends the most when entering a crown glass prism from air?',
    quizOptions: [
      'Red (around 700 nm)',
      'Green (around 530 nm)',
      'Violet (around 400 nm)',
      'All wavelengths bend identically',
    ],
    quizCorrectIndex: 2,
    quizExplanation:
      'Violet has the shortest visible wavelength, giving it the highest refractive index in glass and therefore the steepest bend toward the normal.',
    likesCount: 184,
    commentsCount: 2,
    createdAtMs: Date.now() - 1000 * 60 * 60 * 5,
    starterComments: [
      {
        id: 'c_opt_1',
        authorId: 'edu_clara_euclid',
        authorName: 'Clara Lindqvist',
        authorHandle: 'clara_euclid',
        body: 'The chalk diagram beside the brass vernier makes the exit-face geometry crystal clear for intro lab students.',
        createdAtLabel: '3h ago',
      },
      {
        id: 'c_opt_2',
        authorId: 'edu_kenji_kiln',
        authorName: 'Kenji Takahashi',
        authorHandle: 'kenji_kiln',
        body: 'Lead crystal glass raises n even higher—great bridge to optical glass chemistry.',
        createdAtLabel: '1h ago',
      },
    ],
  },
  {
    id: 'starter_botany_xylem',
    source: 'starter',
    authorId: 'edu_marcus_botany',
    authorName: 'Prof. Marcus Thorne',
    authorHandle: 'thorne_botany',
    authorDiscipline: 'Biology',
    authorInitials: 'MT',
    title: 'Vascular Architecture: How Xylem Lifts Water 100 Meters Without a Pump',
    caption:
      'Hold a leaf over a light table and its branching veins look like a city transit map. That fractal network balances two competing jobs: delivering water to every cell while containing air-bubble embolisms.',
    discipline: 'Biology',
    subtopic: 'Plant Physiology',
    durationMinutes: 4,
    visibility: 'published',
    visualTheme: 'emerald',
    imageUrl: '/src/assets/images/lesson_botany_leaf_1797493812513.jpg',
    imageAlt:
      'Backlit green botanical leaf on a bright laboratory light table revealing hierarchical primary and secondary xylem veins',
    slides: [
      {
        heading: '1. Cohesion-Tension Engine',
        body: 'Sunlight evaporates water inside microscopic stomatal pores. Surface tension pulls neighboring water molecules upward through continuous hydrogen bonds all the way from root hairs.',
        formula: 'Ψ_total = Ψ_s + Ψ_p  (tension < 0)',
      },
      {
        heading: '2. Why Loops Matter in Leaf Veins',
        body: 'Notice the closed loops in the backlit leaf? Reticulate venation provides redundant bypass routes so an insect bite cannot starve the outer leaf margin.',
        formula: 'Flow Q ∝ ΔP · r⁴ / (8ηL)',
      },
      {
        heading: '3. Xylem vs. Phloem Roles',
        body: 'Dead, lignified xylem pipes carry water and dissolved minerals strictly upward. Living phloem sieve tubes actively pump sucrose both up to buds and down to roots.',
        formula: 'Xylem: passive H₂O ↑  |  Phloem: active sugar ↕',
      },
    ],
    quizQuestion:
      'What primary physical force drives water upward through tall tree xylem?',
    quizOptions: [
      'Active ATP pumps inside root hairs',
      'Transpiration pull combined with water cohesion',
      'Capillary rise alone without evaporation',
      'Osmotic pressure from phloem sucrose',
    ],
    quizCorrectIndex: 1,
    quizExplanation:
      'Evaporation from leaves generates negative pressure (tension), pulling an unbroken hydrogen-bonded column of water from the soil.',
    likesCount: 241,
    commentsCount: 1,
    createdAtMs: Date.now() - 1000 * 60 * 60 * 11,
    starterComments: [
      {
        id: 'c_bot_1',
        authorId: 'edu_nadia_vaults',
        authorName: 'Prof. Nadia Al-Mansoor',
        authorHandle: 'nadia_vaults',
        body: 'Biomimicry architecture courses love referencing leaf venation for redundant load and fluid distribution.',
        createdAtLabel: '6h ago',
      },
    ],
  },
  {
    id: 'starter_geometry_golden',
    source: 'starter',
    authorId: 'edu_clara_euclid',
    authorName: 'Clara Lindqvist',
    authorHandle: 'clara_euclid',
    authorDiscipline: 'Mathematics',
    authorInitials: 'CL',
    title: 'Constructing the Golden Ratio With Only a Compass and Straightedge',
    caption:
      'Before calculators existed, Greek geometers constructed irrational proportions cleanly with two simple tools. Bisect a unit square, swing one arc from the midpoint to the corner, and phi drops straight onto the baseline.',
    discipline: 'Mathematics',
    subtopic: 'Euclidean Geometry',
    durationMinutes: 3,
    visibility: 'published',
    visualTheme: 'amber',
    imageUrl: '/src/assets/images/lesson_geometry_compass_1797493810247.jpg',
    imageAlt:
      'Overhead view of brass drafting compass, steel protractor, Fibonacci spiral, and Euclidean triangle construction on archival paper',
    slides: [
      {
        heading: '1. Start With a 1 × 1 Unit Square',
        body: 'Bisect the bottom edge at M so each half measures 1/2. Draw the diagonal from midpoint M to the opposite top corner—by Pythagoras, its length is √(1 + 1/4) = √5 / 2.',
        formula: 'd = √(1² + (1/2)²) = √5 / 2',
      },
      {
        heading: '2. Swing the Compass Arc',
        body: 'Set your compass tip at M, open to length d, and swing down to extend the baseline. Adding that arc to the remaining 1/2 segment gives exact length φ.',
        formula: 'φ = 1/2 + √5 / 2 = (1 + √5) / 2',
      },
      {
        heading: '3. Inside a Regular Pentagon',
        body: 'Every diagonal inside a regular pentagon divides every intersecting diagonal in the exact same golden ratio—the 72° and 36° triangles seen on the drafting sheet.',
        formula: 'diagonal / side = φ ≈ 1.618',
      },
    ],
    quizQuestion:
      'In a 1 × 1 square with bottom midpoint M, what is the radius used to strike the Golden Ratio arc?',
    quizOptions: ['√2 / 2', '√3 / 2', '√5 / 2', '2'],
    quizCorrectIndex: 2,
    quizExplanation:
      'A right triangle with legs 1 and 1/2 has hypotenuse √(1 + 1/4) = √5 / 2; adding 1/2 produces (1 + √5) / 2 = φ.',
    likesCount: 312,
    commentsCount: 1,
    createdAtMs: Date.now() - 1000 * 60 * 60 * 18,
    starterComments: [
      {
        id: 'c_math_1',
        authorId: 'edu_devon_algorithms',
        authorName: 'Devon Brooks',
        authorHandle: 'devon_algorithms',
        body: 'Fun tie-in: consecutive Fibonacci ratios converge to φ because φ is the positive root of x² - x - 1 = 0.',
        createdAtLabel: '9h ago',
      },
    ],
  },
  {
    id: 'starter_chemistry_glaze',
    source: 'starter',
    authorId: 'edu_kenji_kiln',
    authorName: 'Kenji Takahashi',
    authorHandle: 'kenji_kiln',
    authorDiscipline: 'Chemistry',
    authorInitials: 'KT',
    title: 'Oxide Chemistry Inside a Cone 6 Stoneware Kiln',
    caption:
      'Ceramic glazes are not paint—they are carefully balanced silicate glasses melted onto clay at 1,222 °C. A 2% shift in cobalt or iron oxide transforms both color and thermal expansion.',
    discipline: 'Chemistry',
    subtopic: 'Materials Science',
    durationMinutes: 4,
    visibility: 'published',
    visualTheme: 'cobalt',
    imageUrl: '/src/assets/images/lesson_ceramics_glaze_1797493813474.jpg',
    imageAlt:
      'Ceramics chemistry studio table with grid of celadon, cobalt, and iron oxide glazed test tiles beside sample jars and firing logbook',
    slides: [
      {
        heading: '1. The Three Pillars of Every Glaze',
        body: 'Silica (SiO₂) forms the glass network, alumina (Al₂O₃) keeps melted glass from running off vertical walls, and fluxes (CaO, Na₂O, K₂O) lower the melting point from 1,710 °C to kiln range.',
        formula: 'Flux (RO) + Alumina (R₂O₃) + Silica (SiO₂)',
      },
      {
        heading: '2. Transition Metal Colorants',
        body: 'Cobalt carbonate (CoCO₃) yields intense sapphire at just 0.5–1.5%. Iron(III) oxide (Fe₂O₃) produces honey-amber at 2% and deep metallic oil-spot black above 8%.',
        formula: 'Co²⁺ (d⁷)  →  deep blue tetrahedral complex',
      },
      {
        heading: '3. Line-Blend Testing',
        body: 'Rather than guessing, studio chemists fire triaxial grids (like the tile board shown) varying one oxide across columns and cooling rate across rows.',
        formula: 'Cone 6 Oxidation ≈ 1,222 °C (2,232 °F)',
      },
    ],
    quizQuestion:
      'Why is alumina (Al₂O₃) essential in a stoneware glaze formula alongside silica?',
    quizOptions: [
      'It turns the glaze bright cobalt blue',
      'It raises viscosity so molten glaze stays on vertical walls',
      'It drops the kiln temperature below 600 °C',
      'It evaporates water faster before bisque firing',
    ],
    quizCorrectIndex: 1,
    quizExplanation:
      'Without alumina, molten silica glass flows like syrup down the pot; alumina stiffens the melt so it coats evenly.',
    likesCount: 159,
    commentsCount: 0,
    createdAtMs: Date.now() - 1000 * 60 * 60 * 24,
  },
  {
    id: 'starter_arch_keystone',
    source: 'starter',
    authorId: 'edu_nadia_vaults',
    authorName: 'Prof. Nadia Al-Mansoor',
    authorHandle: 'nadia_vaults',
    authorDiscipline: 'Architecture',
    authorInitials: 'NA',
    title: 'Keystone Compression: How Stone Arches Carry Ten-Ton Loads Without Mortar',
    caption:
      'Stone is extraordinarily strong when squeezed and notoriously weak when stretched. An arch converts gravity’s downward pull into pure compressive force locked together by the central wedge.',
    discipline: 'Architecture',
    subtopic: 'Structural Masonry',
    durationMinutes: 3,
    visibility: 'published',
    visualTheme: 'stone',
    imageUrl: '/src/assets/images/lesson_architecture_arch_1797493812822.jpg',
    imageAlt:
      'Upward architectural photograph of sunlit limestone ribbed vaults and central keystone boss in a stone courtyard',
    slides: [
      {
        heading: '1. Tapered Voussoirs & the Keystone',
        body: 'Each wedge-shaped block (voussoir) wants to slide downward under gravity, but its tapered sides press harder into its neighbors, locking the curve in pure compression.',
        formula: 'σ_compression = F_normal / A_contact',
      },
      {
        heading: '2. Horizontal Thrust at the Abutments',
        body: 'Because the arch pushes outward as well as down at its base, builders counter horizontal thrust with thick buttresses or neighboring arches.',
        formula: 'H = w · L² / (8 · rise)',
      },
      {
        heading: '3. Ribbed Vaults Concentrate Load',
        body: 'Look at the stone ribs meeting at the central boss: medieval masons concentrated weight along slender ribs so thinner stone webbing could span the panels between.',
        formula: 'Higher rise  ⇒  Lower outward thrust H',
      },
    ],
    quizQuestion:
      'If two stone arches span the same width, how does doubling the arch height (rise) affect outward horizontal thrust?',
    quizOptions: [
      'It doubles the outward thrust',
      'It cuts the outward thrust roughly in half',
      'Outward thrust stays identical',
      'It reverses compression into tension',
    ],
    quizCorrectIndex: 1,
    quizExplanation:
      'Horizontal thrust H is inversely proportional to arch rise (H = wL² / 8h), so taller arches push outward much less.',
    likesCount: 208,
    commentsCount: 0,
    createdAtMs: Date.now() - 1000 * 60 * 60 * 32,
  },
  {
    id: 'starter_cs_binary_search',
    source: 'starter',
    authorId: 'edu_devon_algorithms',
    authorName: 'Devon Brooks',
    authorHandle: 'devon_algorithms',
    authorDiscipline: 'Computer Science',
    authorInitials: 'DB',
    title: 'Why Binary Search Cuts 1,000,000 Items Down to 20 Comparisons',
    caption:
      'Linear scanning checks items one by one. Whenever data is sorted, each midpoint comparison discards half of the remaining search space—turning linear growth into flat logarithmic speed.',
    discipline: 'Computer Science',
    subtopic: 'Algorithms & Complexity',
    durationMinutes: 3,
    visibility: 'published',
    visualTheme: 'slate',
    interactiveVisual: 'binary-search',
    slides: [
      {
        heading: '1. Halving the Search Space',
        body: 'Compare your target against the middle element. If the target is smaller, the entire upper half is guaranteed irrelevant—no need to inspect a single element there.',
        formula: 'N → N/2 → N/4 → ... → 1',
      },
      {
        heading: '2. Why 2²⁰ ≈ 1,048,576',
        body: 'Every single step cuts the remaining array by factor 2. With 1,000,000 sorted records, 20 steps reduce the search window to a single slot.',
        formula: 'Steps ≤ ⌈log₂(N)⌉',
      },
      {
        heading: '3. The Hidden Precondition',
        body: 'Binary search only works if the array maintains monotonic order. If you insert items unsorted, sorting once (O(N log N)) pays off when you query repeatedly.',
        formula: 'O(log N) query  vs.  O(N) linear scan',
      },
    ],
    quizQuestion:
      'At most how many midpoint comparisons does binary search need to locate a value in 1,024 sorted elements?',
    quizOptions: ['10 comparisons', '32 comparisons', '512 comparisons', '1,024 comparisons'],
    quizCorrectIndex: 0,
    quizExplanation:
      'Since 2¹⁰ = 1,024, halving 1,024 ten times narrows the range down to 1 element.',
    likesCount: 276,
    commentsCount: 0,
    createdAtMs: Date.now() - 1000 * 60 * 60 * 44,
  },
];
