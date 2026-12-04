// Stops along the walk, in downstream order. Distances and day membership are
// worked out from the route geometry at runtime (see app.js), so only positions live here.
window.DAYS = [
  {
    id: 1, fromId: "beckermonds", toId: "kettlewell",
    title: "Day 1 · The infant river",
    blurb:
      "High, quiet and green. The Wharfe is born in Langstrothdale and spends its first miles chattering over limestone ledges past farms that have barely changed in three centuries. The going is easy riverside turf, with only a handful of roads to cross."
  },
  {
    id: 2, fromId: "kettlewell", toId: "burnsall",
    title: "Day 2 · Limestone country",
    blurb:
      "Instead of climbing onto the limestone terraces with the Dales Way, this route keeps to the valley floor: through riverside meadows to Conistone Bridge with Kilnsey Crag looming over the fields, along the edge of Grass Wood, then through Grassington, over Linton Falls and on to Burnsall's famous bridge."
  },
  {
    id: 3, fromId: "burnsall", toId: "ilkley",
    title: "Day 3 · Woods, ruins and the Strid",
    blurb:
      "Gritstone replaces limestone, the river darkens with peat, and the path dives into the oak woods of the Bolton Abbey estate, past a ruined priory and out into the broad lower valley to Ilkley's Old Bridge, where the Dales Way ends and the lower river begins."
  },
  {
    id: 4, fromId: "ilkley", toId: "harewood",
    title: "Day 4 · Into lower Wharfedale",
    blurb:
      "Below Ilkley there is no single waymarked trail: follow the riverside footpaths, field paths and quiet lanes that keep closest to the water. The fells fall back, the valley floor widens into meadows, and the river slides past Otley under the wooded scarp of the Chevin towards the Harewood estate. It is the longest day but almost dead flat; Otley, roughly halfway, is an easy place to split it."
  },
  {
    id: 5, fromId: "harewood", toId: "bostonspa",
    title: "Day 5 · Estates, weirs and an old spa",
    blurb:
      "Park country and red kites: the river curls below the Harewood estate, past Collingham and Linton to Wetherby's bridge and weir, then on through a wooded limestone gorge to the Georgian spa village of Boston Spa."
  },
  {
    id: 6, fromId: "bostonspa", toId: "mouth",
    title: "Day 6 · Brewers' town and the tidal flats",
    blurb:
      "The last day is flat, wide and big-skied. Riverside paths lead to Tadcaster, where the beer is brewed and the stone for York Minster was quarried, then over the low, flood-prone ings to the place where the Wharfe quietly gives itself up to the Ouse."
  }
];

window.STOPS = [
  {
    id: "beckermonds", name: "Beckermonds", lat: 54.21839, lng: -2.19505,
    kind: "source", tagline: "Where two becks become a river",
    text: [
      "The Wharfe begins here, at a tiny cluster of farms where Oughtershaw Beck and Greenfield Beck meet. The name is Old Norse in origin — roughly “the mouth of the becks” — and it is about as honest a place name as you will find.",
      "At around 300 metres up, this is moorland-edge country of curlews in spring and sheep all year. There is no shop, no pub and no bus. Most people get here by taxi or walk up from Buckden and come back down — which, on a fine day, is no hardship."
    ]
  },
  {
    id: "yockenthwaite", name: "Yockenthwaite", lat: 54.20991, lng: -2.15516,
    kind: "antiquity", tagline: "A stone ring by the water",
    text: [
      "“Thwaite” is the Norse word for a clearing, and the dale is full of them. Just past the farm, on a terrace beside the river, is a ring of around twenty stones, usually called the Yockenthwaite stone circle.",
      "It is probably not a true stone circle at all but the kerb of a Bronze Age burial cairn whose mound has long since gone. It doesn't matter much: sit on the bank here, with the river sliding over its limestone shelves, and you can see why people have lingered on this spot for four thousand years."
    ]
  },
  {
    id: "hubberholme", name: "Hubberholme", lat: 54.20013, lng: -2.11474,
    kind: "church", tagline: "J.B. Priestley's favourite place",
    text: [
      "A church, a pub and a bridge. The little church of St Michael is one of the treasures of the Dales: it keeps a rare medieval rood loft, painted and dated to the 1550s, which escaped the reformers by being too remote to bother with.",
      "Look closely at the oak pews for the carved mice of Robert “Mouseman” Thompson. The writer J.B. Priestley loved Hubberholme above almost anywhere, and his ashes lie in the churchyard. The George Inn across the bridge is the natural place to toast him."
    ]
  },
  {
    id: "buckden", name: "Buckden", lat: 54.19045, lng: -2.0903,
    kind: "village", tagline: "Old forest of the deer",
    text: [
      "The name means what it sounds like — the valley of the bucks. In the Middle Ages this was the hub of the hunting forest of Langstrothdale Chase, and the village grew up around the foresters who managed it.",
      "Above the village rises Buckden Pike (702 m). On its summit ridge is a memorial cross to the Polish crew of a Wellington bomber that crashed in a blizzard in 1942; the sole survivor is said to have found his way down by following a fox's tracks in the snow. The route crosses the river at Buckden Bridge, just a short step from the village green and its pub and shop."
    ]
  },
  {
    id: "starbotton", name: "Starbotton", lat: 54.16889, lng: -2.07339,
    kind: "village", tagline: "Rebuilt after the flood",
    text: [
      "Between Buckden and Kettlewell the Dales Way runs along the flat valley floor on the west bank, among stone barns and walls that stripe the hillsides like contour lines. Starbotton sits across the river, tucked under the fell.",
      "In 1686 a cloudburst sent Cam Gill Beck roaring through the village and much of it had to be rebuilt — which is why so many of its cottages carry late-17th-century date stones. The Fox and Hounds is a good lunch stop if you are willing to cross the footbridge."
    ]
  },
  {
    id: "kettlewell", name: "Kettlewell", lat: 54.14666, lng: -2.04923,
    kind: "village", tagline: "End of day one",
    text: [
      "Kettlewell was a market village on the old drove roads and later a lead-mining centre; the spoil heaps and smelt-mill ruins are still up on the fells. Today it is all bunkhouses, tearooms and three pubs, which makes it the obvious first night's stop.",
      "Film fans will recognise it from Calendar Girls, and in August the whole village fills with home-made scarecrows for its scarecrow festival. Great Whernside (704 m), the highest hill in sight, looms to the east."
    ]
  },
  {
    id: "kilnsey", name: "Kilnsey Crag", lat: 54.10598, lng: -2.04514,
    kind: "viewpoint", offRoute: true, tagline: "The great overhang, across the meadows",
    text: [
      "Below Kettlewell the Dales Way climbs away onto the limestone terraces above Conistone. This route stays on the valley floor instead, following riverside paths through hay meadows to Conistone Bridge, where Kilnsey Crag rears up just across the fields.",
      "The crag was undercut by a glacier grinding down the dale, leaving a huge overhang that hangs out over the road — a famous challenge for rock climbers. Kilnsey was once a grange of Fountains Abbey, and Mastiles Lane, the monks' road west towards Malham, still starts beside it."
    ]
  },
  {
    id: "grasswood", name: "Grass Wood", lat: 54.0846, lng: -2.0192,
    kind: "wood", tagline: "Ash woods on the limestone",
    text: [
      "Between Conistone and Grassington the river runs beneath Grass Wood, one of the finest ash woodlands on limestone in the north of England and a nature reserve rich in wild flowers. Hidden among the trees on its crest are the banks of an Iron Age hillfort known as Fort Gregory.",
      "Just before Grassington the river squeezes through a narrow rocky channel called Ghaistrill's Strid, a small preview of the far more dangerous Strid further down the dale."
    ]
  },
  {
    id: "grassington", name: "Grassington", lat: 54.07222, lng: -1.9975,
    kind: "village", tagline: "Lead-mining boom town turned Darrowby",
    text: [
      "Grassington has a cobbled square and steep little streets of stone houses built on the 18th- and 19th-century wealth of the lead mines on the moor above.",
      "It has lately had a second career as Darrowby in the recent television version of All Creatures Great and Small."
    ]
  },
  {
    id: "linton", name: "Linton Falls", lat: 54.0657, lng: -1.99972,
    kind: "water", tagline: "The river drops over a fault",
    text: [
      "Here the Wharfe tumbles over a step in the bedrock where it crosses the Craven Fault, one of the great geological fractures of northern England. A footbridge gives a giddy view straight down into the falls, which are at their best after rain.",
      "On the far bank, the old mill site now houses a small hydro-electric scheme, and a short walk downstream is Linton's ancient riverside church of St Michael, which serves a cluster of villages rather than one."
    ]
  },
  {
    id: "hebden", name: "Hebden Suspension Bridge", lat: 54.05713, lng: -1.96263,
    kind: "bridge", tagline: "A blacksmith's bridge",
    text: [
      "Built in 1885 by a local blacksmith after people drowned trying to use the stepping stones in flood, this slender suspension bridge is one of the most photographed spots on the river. The stepping stones are still there beside it for those who fancy them on a low-water day.",
      "Downstream the river squeezes past the limestone cliff of Loup Scar, a favourite summer swimming hole — though, as everywhere on the Wharfe, the water can rise fast."
    ]
  },
  {
    id: "burnsall", name: "Burnsall", lat: 54.04747, lng: -1.95233,
    kind: "village", tagline: "Five arches and a village green",
    text: [
      "Burnsall's five-arched bridge, the village green running down to the water and the fells behind make one of the classic views of the Dales. The church of St Wilfrid keeps a collection of Viking-age carved stones, including hogback grave markers.",
      "Every August the village holds its Feast Sports, including one of the oldest fell races in England — straight up the hill behind the pub and straight back down again. The Red Lion by the bridge is the end of day two."
    ]
  },
  {
    id: "appletreewick", name: "Appletreewick", lat: 54.03648, lng: -1.92016,
    kind: "village", tagline: "The Dick Whittington of the Dales",
    text: [
      "A one-street village with two pubs, sitting a little above the river. William Craven, born here in the 16th century, walked to London, made a fortune in the cloth trade and became Lord Mayor in 1610 — then sent money home to rebuild bridges and found a school.",
      "Above the village the gritstone outcrops of Simon's Seat break the skyline. The river here is wide and shallow, full of dippers and grey wagtails."
    ]
  },
  {
    id: "barden", name: "Barden Bridge & Tower", lat: 54.0126, lng: -1.92184,
    kind: "castle", tagline: "The Shepherd Lord's tower",
    text: [
      "The graceful arched bridge carries a date of 1676, when it was rebuilt after a flood. Just above it stands the roofless shell of Barden Tower, a hunting lodge of the Clifford family.",
      "Henry Clifford, the “Shepherd Lord”, was hidden as a boy among shepherds during the Wars of the Roses and later preferred this quiet tower to his castle at Skipton. Lady Anne Clifford, indefatigable restorer of her family's buildings, repaired it in the 1650s."
    ]
  },
  {
    id: "strid", name: "The Strid", lat: 54.00338, lng: -1.90282,
    kind: "danger", tagline: "The whole river through a slot",
    text: [
      "In Strid Wood the entire Wharfe is forced into a channel of gritstone only a few metres wide. It looks almost jumpable. Do not try. The water is very deep, the rock walls are undercut and the current is ferocious; people who fall in rarely come out.",
      "Legend says the Boy of Egremond, heir to the Romille estates, drowned here when his hound held back on the leap, and his grieving mother gave land to the canons who built Bolton Priory. The ancient oak woods around it are a protected site and glorious in spring, when the ground is blue with bluebells."
    ]
  },
  {
    id: "priory", name: "Bolton Priory", lat: 53.98381, lng: -1.88809,
    kind: "ruin", tagline: "Turner's ruin on the riverbank",
    text: [
      "Augustinian canons moved here in 1154 and built a great priory on a bend of the river. It was dissolved in 1539, but the nave was kept as the parish church and is still in use, standing against the roofless choir and transepts — a combination that drew Turner, Landseer and generations of painters.",
      "Upstream, the Cavendish Pavilion café marks the start of the woods; at the priory itself you can cross the river on a long line of stepping stones, or chicken out on the footbridge beside them."
    ]
  },
  {
    id: "addingham", name: "Addingham", lat: 53.94452, lng: -1.88529,
    kind: "village", offRoute: true, tagline: "Mills and an old riverside church",
    text: [
      "The valley is broader and gentler now, a landscape of meadows and mill villages. Addingham was one of the early cradles of the factory system, with water-powered mills along the river from the late 18th century.",
      "The path passes its church of St Peter, on a much older Christian site beside the water, before the final pull through the fields to Ilkley."
    ]
  },
  {
    id: "ilkley", name: "Ilkley Old Bridge", lat: 53.92906, lng: -1.83044,
    kind: "bridge", tagline: "End of the Dales Way, start of the lower river",
    text: [
      "The humpbacked 17th-century packhorse bridge is the official start of the Dales Way — so you have, in effect, walked it backwards, with the river as your guide. Ilkley began as the Roman fort of Olicana and grew into a Victorian spa town.",
      "Above the town is Ilkley Moor, home of Yorkshire's unofficial anthem. And in 2020 this stretch of the Wharfe became the first river in England designated as bathing water. From here on there is no waymarked trail; the route follows riverside footpaths and lanes."
    ]
  },
  {
    id: "otley", name: "Otley", lat: 53.9058, lng: -1.6930,
    kind: "village", tagline: "Chippendale's market town under the Chevin",
    text: [
      "Otley is an old market town of yards, inns and a riverside park, overlooked by the Chevin, a wooded gritstone ridge whose top, Surprise View, looks right up the dale you have just walked. The furniture maker Thomas Chippendale was born here in 1718, and his statue stands in the town.",
      "J.M.W. Turner was a frequent guest at nearby Farnley Hall, and the skies over the Chevin are said to have found their way into his paintings. The river here is broad and quick over its gravel beds, a favourite of anglers and herons."
    ]
  },
  {
    id: "harewood", name: "Harewood Bridge", lat: 53.9070, lng: -1.5200,
    kind: "bridge", tagline: "Below the great house, under the kites",
    text: [
      "The river passes beneath the parkland of Harewood House, built in the 1760s for the Lascelles family to designs by John Carr, with interiors by Robert Adam, furniture by Chippendale and a landscape by Capability Brown. The old bridge carries the Leeds road over the river.",
      "Look up: red kites were reintroduced on the Harewood estate in 1999 and are now a common sight over lower Wharfedale, wheeling on long forked tails. End of day four; there are places to stay at Harewood and in the villages nearby."
    ]
  },
  {
    id: "wetherby", name: "Wetherby", lat: 53.9270, lng: -1.3860,
    kind: "village", tagline: "Coaching town, bridge and weir",
    text: [
      "Wetherby grew up where the Great North Road crossed the Wharfe, roughly halfway between London and Edinburgh, and its coaching inns did good business for centuries. The bridge, widened over the years, sits beside a long curving weir that once powered the town's mill.",
      "Upstream, the river loops through Collingham and Linton in quiet farmland; downstream it starts to cut down through a little gorge in the magnesian limestone."
    ]
  },
  {
    id: "bostonspa", name: "Boston Spa & Thorp Arch", lat: 53.9045, lng: -1.3440,
    kind: "village", tagline: "A Georgian spa on the gorge",
    text: [
      "In the mid-18th century a sulphurous spring was found by the river, and Boston Spa grew into a small spa resort with a handsome Georgian high street. A bridge crosses the wooded gorge to Thorp Arch, a village built around a green.",
      "Today Boston Spa is best known as the home of one of the British Library's great northern stores, where millions of books and journals are kept. End of day five."
    ]
  },
  {
    id: "newtonkyme", name: "Newton Kyme", lat: 53.8975, lng: -1.2985,
    kind: "church", tagline: "Romans by the river",
    text: [
      "The riverside path from Thorp Arch to Tadcaster is one of the loveliest on the lower Wharfe. Near Newton Kyme the fields hide the outline of a Roman fort, guarding the crossing of a road that ran north from the Roman town at Tadcaster.",
      "Little is visible above ground, but the old church and hall sit close to the river in a landscape that has been farmed for two thousand years."
    ]
  },
  {
    id: "tadcaster", name: "Tadcaster", lat: 53.8848, lng: -1.2615,
    kind: "brewery", tagline: "Beer, stone and a viaduct to nowhere",
    text: [
      "Tadcaster is a brewing town: Samuel Smith's, John Smith's and a big modern brewery all stand within a few streets, and on the right day the whole town smells of malt. The pale magnesian limestone quarried nearby built much of York Minster, carried by boat down this river and up the Ouse.",
      "Just upstream is the Virgin Viaduct, built in the 1840s for a railway that was never finished, and now a footpath. The town bridge partly collapsed in the floods of December 2015, splitting the town in two until it reopened in 2017 — a reminder of how big this gentle river can get."
    ]
  },
  {
    id: "ulleskelf", name: "Ulleskelf", lat: 53.8530, lng: -1.2140,
    kind: "village", tagline: "The ings: river meadows made to flood",
    text: [
      "Below Tadcaster the land flattens into ings — low riverside meadows that flood most winters and are full of wading birds and wildfowl when they do. Flood banks keep the river in its place, and the path often runs along the top of them.",
      "The skies are huge, the hills a memory. Ulleskelf has a small railway station, useful for a quick exit if the weather turns."
    ]
  },
  {
    id: "mouth", name: "Wharfe's Mouth", lat: 53.8446, lng: -1.1346,
    kind: "finish", tagline: "Journey's end: the Wharfe meets the Ouse",
    text: [
      "And here it ends: no drama, just a muddy junction of waters between flood banks in flat farmland, where the Wharfe slips into the broad, brown, tidal Ouse. From here its water travels on past Selby and Goole to the Humber and the North Sea.",
      "Just downstream, Cawood has the gatehouse of the Archbishops of York's palace, where Cardinal Wolsey was arrested in 1530, and buses back towards York and Selby (check timetables). You have followed one river from a meeting of moorland becks to its end."
    ]
  }
];
