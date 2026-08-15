// ============================================================
//  WanderHub — Database Seeder
//  File    : backend/seed.js
//  Usage   : node seed.js          (wipes & reseeds all data)
//
//  Seeds   : 2 users (admin + demo, both pre-verified)
//            27 destinations   (images from /public/images)
//            14 hotels
//            26 packages       (full itineraries, no placeholders)
//            ~40 bookings      (spread over 12 months → analytics)
//            ~30 reviews       (auto-recalcs package ratings)
// ============================================================

import dotenv from "dotenv";
import mongoose from "mongoose";
import dns from "dns";

// Some ISPs block SRV lookups that mongodb+srv:// needs (same fix as config/db.js)
dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]);
import User from "./models/User.js";
import Destination from "./models/Destination.js";
import Hotel from "./models/Hotel.js";
import Package from "./models/Package.js";
import Booking from "./models/Booking.js";
import Review from "./models/Review.js";
import Notification from "./models/Notification.js";

dotenv.config();

// ── Destinations ──────────────────────────────────────────────
const DESTINATIONS = [
    { name: "Goa", images: ["/images/goa.png", "/images/goa_2.jpg", "/images/goa.jpg"], description: "India's beach capital — golden sands, Portuguese heritage, seafood shacks and legendary nightlife along the Arabian Sea.", popularTag: "Beach", bestSeasonToVisit: "October to March is ideal — the monsoon retreats by late September, leaving behind clean beaches and cool sea breezes. Temperatures hover between 20–32 °C, making beach days, water sports, and nightlife all comfortable. The Christmas and New Year period is particularly festive. Avoid June–September when heavy rains flood beach roads and most shacks close." },
    { name: "Manali", images: ["/images/manali.jpg", "/images/manali_2.jpg"], description: "A Himalayan resort town of pine forests, snow peaks and adventure sports on the Beas river.", popularTag: "Hill Station", bestSeasonToVisit: "May to June for trekkers and adventure seekers — roads to Rohtang and Solang are fully open, wildflowers carpet the meadows, and temperatures stay between 10–25 °C. October is stunning for golden-leaf colour before the first snow. December to February is great for snow activities if you're prepared for sub-zero nights and possible road closures. Avoid the July–August monsoon when landslides are frequent." },
    { name: "Kashmir", images: ["/images/kashmir.png", "/images/kashmir_2.jpg"], description: "Paradise on Earth — shikara rides on Dal Lake, saffron fields, and houseboats beneath snow-dusted mountains.", popularTag: "Hill Station", bestSeasonToVisit: "April to June and September to October are the sweet spots. Spring brings almond blossoms and tulip festivals around Dal Lake; autumn turns the chinar trees fiery gold. Temperatures during these periods range from 5–25 °C — perfect for houseboat stays, Mughal garden walks, and the Gulmarg gondola. Winter (December–February) is popular for skiing at Gulmarg, though heavy snowfall can disrupt travel. Avoid July–August when the valley receives significant rainfall." },
    { name: "Kerala", images: ["/images/kerala.png", "/images/kerala_2.jpg"], description: "God's Own Country — emerald backwaters, spice plantations, ayurveda retreats and serene houseboat cruises.", popularTag: "Domestic", bestSeasonToVisit: "September to March is the prime season — the monsoon clears up, the backwaters are full, and the landscape is intensely green. December to February is peak tourist season with the most stable weather (24–33 °C). The Onam festival in August–September offers a unique cultural window despite light rain. Avoid June–August for houseboat cruises, though Ayurveda retreats actually prefer the Karkidakam monsoon month for treatments." },
    { name: "Leh Ladakh", images: ["/images/leh_ladakh.png", "/images/leh_2.jpg"], description: "High-altitude desert of monasteries, blue lakes and the world's greatest road trips across mountain passes.", popularTag: "Adventure", bestSeasonToVisit: "June to September is the only fully accessible window — the Manali–Leh and Srinagar–Leh highways are open, all high passes are driveable, and Pangong Lake is at its most vivid blue. July–August is peak season with the Hemis festival adding cultural richness. Temperatures range from 10–25 °C by day. The rest of the year sees most roads closed under deep snow; only fly-in visits are possible in winter." },
    { name: "Rajasthan", images: ["/images/rajasthan.png", "/images/rajasthan_2.jpg"], description: "Land of kings — amber forts, blue cities, desert safaris and palaces frozen in golden time.", popularTag: "Cultural", bestSeasonToVisit: "October to February is the best time — desert temperatures drop to a manageable 8–25 °C and the light is perfect for fort photography. November hosts the Pushkar Camel Fair, one of India's great spectacles. Avoid April to June when temperatures regularly exceed 45 °C in Jaisalmer and Bikaner, and July–September brings intermittent monsoon rains, though they make Udaipur's lakes beautiful." },
    { name: "Sikkim & Darjeeling", images: ["/images/sikkim_darjeeling.png"], description: "Toy trains, tea gardens and Kanchenjunga sunrises in India's most charming eastern Himalayas.", popularTag: "Hill Station", bestSeasonToVisit: "March to May for rhododendron forests in bloom and crystal-clear Kanchenjunga views; October to November after the monsoon for the sharpest mountain sightlines during the toy train and Tiger Hill sunrise. Both windows have temperatures of 8–20 °C. Avoid June–September when the region receives some of India's heaviest rainfall, causing frequent landslides and road closures." },
    { name: "Uttarakhand", images: ["/images/uttarakhand.png"], description: "Devbhoomi — yoga on the Ganges at Rishikesh, hill stations of Mussoorie and the Valley of Flowers.", popularTag: "Hill Station", bestSeasonToVisit: "February to April for the Valley of Flowers and Auli skiing (snow lingers till March); September to November for clear post-monsoon skies at Kedarnath and Badrinath, with temperatures of 10–25 °C. Rishikesh is pleasant almost year-round, but rafting is best September to June. July–August monsoon closes many high-altitude Char Dham routes due to landslides." },
    { name: "Spiti Valley", images: ["/images/spiti.png"], description: "The middle land between India and Tibet — lunar landscapes, thousand-year monasteries and star-flooded skies.", popularTag: "Adventure", bestSeasonToVisit: "Mid-June to mid-October is the only viable window — before June the higher passes are buried under 10–15 ft of snow, and after October fresh snowfall can trap vehicles in the valley. July and August are warmest (5–20 °C at 12,000+ ft) and the road from Shimla via Kinnaur is at its safest. Many travellers combine it with the Manali exit through the Atal Tunnel." },
    { name: "Himachal", images: ["/images/himachal.jpg"], description: "Shimla's colonial charm to Kasol's hippie trails — the full Himalayan hill-station experience.", popularTag: "Hill Station", bestSeasonToVisit: "March to June: Shimla and Kasauli are perfect for mild hill-station weather (10–25 °C); Kasol and the Parvati Valley are in full colour before summer heat arrives lower down. September to November is equally good after the monsoon clears. Avoid July–August in Kheerganga and Malana as flash floods are a serious risk on the trekking trails." },
    { name: "Agra & Varanasi", images: ["/images/up.png"], description: "The Taj Mahal at dawn and Ganga aarti at dusk — India's most iconic heritage circuit.", popularTag: "Cultural", bestSeasonToVisit: "October to March is the best window — winter mornings bring mist that makes the Taj Mahal glow ethereally, and cool temperatures (5–25 °C) make walking the riverside ghats comfortable. The Ganga Mahotsav festival in November is a cultural highlight in Varanasi. Avoid the summer months (April–June) when Agra hits 45 °C, and the August monsoon when Varanasi's ghats partially flood." },
    { name: "South India", images: ["/images/south.jpg"], description: "Temple towns of Madurai and Thanjavur, Chettinad cuisine and the serene Coromandel coast.", popularTag: "Cultural", bestSeasonToVisit: "November to February is ideal for covering Tamil Nadu's temple circuit — temperatures stay at 22–30 °C and rainfall is minimal after the northeast monsoon ends by December. The Pongal festival in January adds a vibrant cultural layer. Avoid October and November on the coast when the northeast monsoon can cause flooding. Madurai and Trichy are tolerable even in summer due to the Vaigai plains breeze." },
    { name: "Maldives", images: ["/images/maldives.jpg", "/images/maldives_2.jpg"], description: "Overwater villas, bioluminescent beaches and coral reefs in the Indian Ocean's most exclusive atolls.", popularTag: "Luxury", bestSeasonToVisit: "November to April is the dry season — the northeast trade winds keep skies clear, visibility in the lagoon reaches 30+ metres, and water temperatures hover at 28–30 °C. December to February is peak season (book 6–9 months in advance). May to October brings the southwest monsoon with rougher seas and discounted resort rates, and the surfing is excellent." },
    { name: "Dubai", images: ["/images/dubai.png", "/images/dubai.avif"], description: "Desert safaris, the Burj Khalifa and gold souks — the ultimate playground of superlatives.", popularTag: "Luxury", bestSeasonToVisit: "November to March is the golden season — temperatures drop to a delightful 18–28 °C, outdoor attractions like the desert safari are fully enjoyable, and it's peak events season with the Dubai Shopping Festival. Avoid June to September when heat exceeds 42 °C by day, though indoor malls and parks remain fully air-conditioned." },
    { name: "Bali", images: ["/images/bali.png", "/images/bali.avif"], description: "Island of the Gods — rice terraces, cliff temples, surf breaks and jungle infinity pools.", popularTag: "International", bestSeasonToVisit: "April to October is Bali's dry season — low humidity, clear skies, and ideal conditions for rice-terrace hikes and beach clubs. July and August are busiest; May, June, and September offer the same weather with fewer crowds. The wet season (November to March) brings heavy afternoon showers but prices drop significantly and temples and yoga retreats are peaceful." },
    { name: "Thailand", images: ["/images/thailand.png", "/images/thailand.avif"], description: "Bangkok's street food, Phuket's limestone bays and island-hopping in turquoise Andaman waters.", popularTag: "Beach", bestSeasonToVisit: "November to February is the prime season — cool, dry weather across the country with temperatures of 22–32 °C, ideal for island hopping, temple tours, and Chiang Mai's mountain treks. March–April is very hot but Songkran (Thai New Year water festival) in April is unmissable. Avoid May to October on the Andaman coast; the Gulf coast (Koh Samui) is sunny from October to February instead." },
    { name: "Singapore", images: ["/images/singapore.png", "/images/singapore_2.jpg"], description: "Gardens by the Bay, hawker centres and the world's best airport — Asia's gleaming city-state.", popularTag: "Family", bestSeasonToVisit: "Singapore is a year-round destination with consistent temperatures of 25–33 °C. February to April is the driest stretch; November to January brings the northeast monsoon with heavier but brief showers. The Formula 1 Grand Prix in September and Chinese New Year in January/February are the most festive periods — book well in advance as hotel prices spike significantly." },
    { name: "Vietnam", images: ["/images/vietnam.png", "/images/vietnam_2.jpg"], description: "Ha Long Bay cruises, lantern-lit Hoi An and the world's best coffee culture.", popularTag: "International", bestSeasonToVisit: "The best timing depends on the region. For north Vietnam (Hanoi, Ha Long Bay), October to April is ideal — cool and dry. For central Vietnam (Hoi An), February to May offers the least rain. For south Vietnam, November to April avoids the rainy season. The Tet (Lunar New Year) holiday in January/February is culturally rich but causes business closures — plan around it." },
    { name: "Malaysia", images: ["/images/malaysia.png", "/images/malaysia_2.jpg"], description: "Petronas Towers, Langkawi beaches and Borneo rainforests — truly Asia in one country.", popularTag: "Family", bestSeasonToVisit: "May to September is the drier season on the west coast (Kuala Lumpur, Langkawi, Penang). The east coast and Sabah/Sarawak are best from March to October. November to February brings the northeast monsoon with heavy rains to the east coast. The Thaipusam festival in January/February at Batu Caves is one of Asia's most spectacular. Temperatures stay at 27–35 °C throughout the year." },
    { name: "Japan", images: ["/images/japan.jpg", "/images/japan_2.jpg"], description: "Cherry blossoms, bullet trains, Kyoto temples and Tokyo neon — tradition meets tomorrow.", popularTag: "International", bestSeasonToVisit: "Cherry blossom season (late March to mid-April) and autumn foliage (mid-October to November) are Japan's most iconic times — book hotels 6 months in advance as these periods sell out fast. May to June is also lovely with mild temperatures and fewer crowds. July to September is hot and humid with August typhoon risk; January to February is cold but ideal for skiing in Hokkaido and Nagano." },
    { name: "Paris & France", images: ["/images/paris.avif", "/images/france.png"], description: "The Eiffel Tower, Louvre masterpieces, Loire châteaux and café culture perfected.", popularTag: "International", bestSeasonToVisit: "April to June is the classic time — Paris in bloom, warm café terraces, and the Loire Valley carpeted in wildflowers. September and October are equally charming with harvest season in the wine regions. July and August are hot (30–35 °C) and extremely crowded at major museums — book skip-the-line tickets well in advance. December is magical for Christmas markets and Lyon's Festival of Lights." },
    { name: "Switzerland", images: ["/images/switzerland.avif"], description: "Glacier Express journeys, Interlaken adventures and chocolate-box villages under the Alps.", popularTag: "Luxury", bestSeasonToVisit: "December to March for skiing at Zermatt, Verbier, and Grindelwald — the Alps have reliable snow and the Glacier Express runs on its most dramatic route. May to September for hiking, cycling, and lake cruises with temperatures of 18–26 °C in the valleys. June to August is peak summer with festivals and the best mountain visibility. Avoid late October and November as many mountain lifts close before the ski season opens." },
    { name: "Greece", images: ["/images/greece.jpg", "/images/greece_2.jpg"], description: "Santorini sunsets, Athens' Acropolis and island-hopping across the wine-dark Aegean.", popularTag: "International", bestSeasonToVisit: "May, June, and September are the sweet spots — warm enough to swim (22–28 °C), but without the brutal July–August heat (38 °C+) and ferry queues during peak European summer. Santorini sunsets are most photogenic in the low-angle October light. Athens is walkable from March to June and mid-September to November. Avoid July and August unless you book well in advance and can tolerate large crowds." },
    { name: "Turkey", images: ["/images/turkey.jpg", "/images/turkey_2.jpg"], description: "Cappadocia balloon sunrises, Istanbul's bazaars and the travertine terraces of Pamukkale.", popularTag: "Cultural", bestSeasonToVisit: "April to June and September to October are ideal — Istanbul is at its most pleasant (18–28 °C), Cappadocia balloon flights operate reliably, and the turquoise coast beaches are warm without being overcrowded. The Mevlana (Whirling Dervishes) festival in Konya happens in December. Avoid July and August in interior Anatolia where temperatures exceed 40 °C." },
    { name: "Egypt", images: ["/images/egypt.jpg", "/images/egypt_2.jpg"], description: "Pyramids of Giza, Nile cruises and pharaonic treasures — 5000 years of wonder.", popularTag: "Cultural", bestSeasonToVisit: "October to April is the only comfortable time to visit the open-air monuments — temperatures in Luxor and Aswan drop from a lethal 48 °C summer to a pleasant 18–28 °C. The Nile cruise experience is best from November to February when the river is calm. The Red Sea coast has good diving year-round. Ramadan (dates vary) can affect restaurant opening hours but adds a unique cultural atmosphere." },
    { name: "New York", images: ["/images/new_york.jpg", "/images/newyork_2.jpg"], description: "Broadway lights, Central Park seasons and the skyline that never sleeps.", popularTag: "International", bestSeasonToVisit: "September to November is New York at its finest — Central Park turns amber and gold, temperatures are crisp (12–22 °C), and the city's cultural season (Broadway, museums) is in full swing. Late November to January brings holiday magic with Rockefeller tree lighting and Christmas window displays. April to June is also lovely. Avoid July and August when the city is sticky, crowded, and hotel prices peak." },
    { name: "Australia", images: ["/images/australia.jpg", "/images/australia_2.jpg"], description: "Sydney Harbour, the Great Barrier Reef and Outback adventures Down Under.", popularTag: "Wildlife", bestSeasonToVisit: "Australia's seasons are reversed from the northern hemisphere. September to November (spring) and March to May (autumn) are ideal for Sydney and Melbourne — warm days with minimal crowds. October to December is best for the Great Barrier Reef with the clearest water. The Northern Territory and Red Centre (Uluru) are best visited April to August during the dry season, avoiding the October to April build-up and monsoon rains." },
    { name: "South Africa", images: ["/images/south_africa.png", "/images/south_africa_2.jpg"], description: "Big Five safaris, Cape Town's Table Mountain and the Garden Route's wild coast.", popularTag: "Wildlife", bestSeasonToVisit: "May to September is the dry season in Kruger and the Lowveld — vegetation thins out and animals gather at waterholes, making game drives significantly more rewarding. Cape Town is best November to March (summer) for beaches and the Peninsula drive. July to August is peak safari season with the best Big Five viewing odds. Avoid the Kruger region during December to February when heavy rain makes roads muddy and foliage dense." },
];


// ── Hotels ────────────────────────────────────────────────────
const HOTELS = [
    { name: "Taj Fort Aguada Resort", images: ["/images/goaHotel.jpg"], stars: 5, facilities: ["Private Beach", "Infinity Pool", "Spa", "WiFi", "3 Restaurants", "Gym"], roomTypes: [{ type: "Sea View Deluxe", price: 14500 }, { type: "Villa Suite", price: 26000 }], price: 14500, location: "Candolim, Goa" },
    { name: "Baga Beach Boutique Stay", images: ["/images/shotel.jpg"], stars: 4, facilities: ["Pool", "Breakfast", "WiFi", "Bar", "Airport Shuttle"], roomTypes: [{ type: "Standard", price: 4200 }, { type: "Premium Pool View", price: 6800 }], price: 4200, location: "Baga, Goa" },
    { name: "Snow Valley Resort Manali", images: ["/images/hhotel.jpg"], stars: 4, facilities: ["Mountain View", "Bonfire", "Restaurant", "WiFi", "Heater"], roomTypes: [{ type: "Valley View", price: 5500 }, { type: "Luxury Cottage", price: 9200 }], price: 5500, location: "Old Manali" },
    { name: "The LaLiT Grand Palace", images: ["/images/kasmirhotel.jpg"], stars: 5, facilities: ["Palace Heritage", "Dal Lake View", "Spa", "Fine Dining", "Butler Service"], roomTypes: [{ type: "Palace Room", price: 16000 }, { type: "Maharaja Suite", price: 32000 }], price: 16000, location: "Srinagar, Kashmir" },
    { name: "Houseboat Sukoon Kashmir", images: ["/images/KHotel.jpg"], stars: 4, facilities: ["Houseboat", "All Meals", "Shikara Transfers", "WiFi"], roomTypes: [{ type: "Deluxe Cabin", price: 8500 }], price: 8500, location: "Dal Lake, Srinagar" },
    { name: "Kumarakom Lake Resort", images: ["/images/lhotel.jpg"], stars: 5, facilities: ["Backwater View", "Ayurveda Spa", "Infinity Pool", "Houseboat Cruise"], roomTypes: [{ type: "Heritage Villa", price: 12800 }, { type: "Pool Villa", price: 19500 }], price: 12800, location: "Kumarakom, Kerala" },
    { name: "Ladakh Sarai Camp", images: ["/images/sihotel.jpg"], stars: 3, facilities: ["Luxury Tents", "Oxygen Support", "Bonfire", "All Meals"], roomTypes: [{ type: "Deluxe Tent", price: 4800 }], price: 4800, location: "Leh, Ladakh" },
    { name: "Umaid Bhawan Heritage", images: ["/images/r_hotel.jpg"], stars: 5, facilities: ["Palace Stay", "Royal Dining", "Pool", "Museum Access", "Peacock Gardens"], roomTypes: [{ type: "Heritage Room", price: 15500 }, { type: "Royal Suite", price: 38000 }], price: 15500, location: "Jodhpur, Rajasthan" },
    { name: "Adaaran Prestige Vadoo", images: ["/images/sphotel.jpg"], stars: 5, facilities: ["Overwater Villa", "Private Pool", "House Reef", "All-Inclusive", "Seaplane Transfer"], roomTypes: [{ type: "Water Villa", price: 42000 }, { type: "Sunset Villa", price: 55000 }], price: 42000, location: "South Malé Atoll, Maldives" },
    { name: "Atlantis The Palm", images: ["/images/uphotel.jpg"], stars: 5, facilities: ["Aquaventure Park", "Lost Chambers", "Private Beach", "Kids Club", "22 Restaurants"], roomTypes: [{ type: "Ocean Deluxe", price: 28000 }, { type: "Imperial Suite", price: 95000 }], price: 28000, location: "Palm Jumeirah, Dubai" },
    { name: "Ubud Jungle Resort", images: ["/images/ukhotel.jpg"], stars: 4, facilities: ["Jungle Infinity Pool", "Yoga Shala", "Spa", "Rice Field View"], roomTypes: [{ type: "Jungle Villa", price: 7800 }, { type: "Private Pool Villa", price: 13500 }], price: 7800, location: "Ubud, Bali" },
    { name: "Phuket Marina Bay Hotel", images: ["/images/goaHotel.jpg"], stars: 4, facilities: ["Beachfront", "Pool Bar", "Dive Centre", "WiFi"], roomTypes: [{ type: "Superior", price: 5600 }, { type: "Ocean Suite", price: 11000 }], price: 5600, location: "Patong, Phuket" },
    { name: "Marina Bay City Hotel", images: ["/images/shotel.jpg"], stars: 4, facilities: ["Rooftop Pool", "City View", "Breakfast", "MRT Access"], roomTypes: [{ type: "Club Room", price: 9800 }], price: 9800, location: "Marina Bay, Singapore" },
    { name: "Alpine Grand Interlaken", images: ["/images/hhotel.jpg"], stars: 5, facilities: ["Alps View", "Ski Shuttle", "Spa", "Fondue Restaurant"], roomTypes: [{ type: "Alpine Room", price: 21000 }, { type: "Panorama Suite", price: 36000 }], price: 21000, location: "Interlaken, Switzerland" },
];

// ── Packages (destination name → data) ────────────────────────
// hotels: indexes into HOTELS; images reuse destination assets.
const PACKAGES = [
    {
        title: "Goa Beach Bliss — Sun, Sand & Nightlife", destination: "Goa", images: ["/images/goa_2.jpg", "/images/goa.png", "/images/goa.jpg"],
        price: 12999, duration: 5, category: "Beach", hotels: [0, 1], rating: 4.6,
        included: ["Return flights from Delhi", "4 nights hotel with breakfast", "North Goa sightseeing", "Sunset cruise on the Mandovi", "Airport transfers"],
        excluded: ["Lunch & dinner", "Water sports", "Travel insurance"],
        travelPlan: [
            { day: 1, title: "Arrival & Calangute sunset", description: "Land in Goa, check in, and ease into the evening with golden hour at Calangute beach." },
            { day: 2, title: "North Goa loop", description: "Fort Aguada, Anjuna flea market, Vagator cliffs and the famous Curlies shack." },
            { day: 3, title: "Old Goa heritage", description: "Basilica of Bom Jesus, Se Cathedral and a spice plantation lunch." },
            { day: 4, title: "Mandovi sunset cruise", description: "Free beach morning, then a live-music cruise with Goan folk dances." },
            { day: 5, title: "Departure", description: "Beach breakfast and airport drop." },
        ],
    },
    {
        title: "Manali Snow Adventure Trek", destination: "Manali", images: ["/images/manali_2.jpg", "/images/manali.jpg"],
        price: 18500, duration: 6, category: "Adventure", hotels: [2], rating: 4.7,
        included: ["Volvo transfers ex-Delhi", "5 nights stay", "Solang Valley day trip", "Certified trek guide", "All breakfasts & dinners"],
        excluded: ["Rohtang permits", "Paragliding", "Personal gear"],
        travelPlan: [
            { day: 1, title: "Arrival in Manali", description: "Check in and acclimatise with a stroll down Old Manali's cafés." },
            { day: 2, title: "Solang Valley", description: "Ropeway, zorbing and snow point — adrenaline day one." },
            { day: 3, title: "Jogini waterfall trek", description: "A gentle 3-hour trail through Vashisht's hot springs and orchards." },
            { day: 4, title: "Hampta Pass approach", description: "Drive to Jobra and trek the pine-and-boulder trail to Chika meadows." },
            { day: 5, title: "Naggar Castle & art day", description: "Roerich gallery, castle views and riverside maggi." },
            { day: 6, title: "Departure", description: "Morning café hop, overnight Volvo back to Delhi." },
        ],
    },
    {
        title: "Kashmir Paradise — Srinagar, Gulmarg & Pahalgam", destination: "Kashmir", images: ["/images/kashmir_2.jpg", "/images/kashmir.png"],
        price: 22000, duration: 7, category: "Hill Station", hotels: [3, 4], rating: 4.8,
        included: ["1 night houseboat + 5 nights hotels", "Shikara ride on Dal Lake", "Gulmarg gondola (Phase 1)", "All transfers in private cab", "Daily breakfast & dinner"],
        excluded: ["Flights", "Pony rides", "Phase 2 gondola"],
        travelPlan: [
            { day: 1, title: "Srinagar arrival & houseboat", description: "Shikara transfer to your carved-cedar houseboat; floating market at dusk." },
            { day: 2, title: "Mughal gardens", description: "Nishat, Shalimar and Chashme Shahi followed by saffron fields of Pampore." },
            { day: 3, title: "Gulmarg gondola", description: "Asia's highest cable car to Kongdoori — snow play and Himalayan views." },
            { day: 4, title: "Pahalgam via Awantipora", description: "Lidder river valley, Betaab valley and shepherd villages." },
            { day: 5, title: "Aru & Chandanwari", description: "Meadow picnics where Bollywood classics were filmed." },
            { day: 6, title: "Srinagar old city", description: "Jamia Masjid, copperware bazaars and kahwa tasting." },
            { day: 7, title: "Departure", description: "Airport drop with a box of fresh walnut fudge." },
        ],
    },
    {
        title: "Kerala Backwaters & Ayurveda Retreat", destination: "Kerala", images: ["/images/kerala_2.jpg", "/images/kerala.png"],
        price: 15800, duration: 5, category: "Domestic", hotels: [5], rating: 4.6,
        included: ["Premium houseboat night (all meals)", "Ayurvedic massage session", "Munnar tea estate tour", "Kathakali show", "Private AC cab"],
        excluded: ["Flights", "Additional spa therapies"],
        travelPlan: [
            { day: 1, title: "Kochi arrival", description: "Chinese fishing nets, Fort Kochi cafés and a Kathakali evening." },
            { day: 2, title: "Munnar tea hills", description: "Winding roads through emerald estates; tea museum tasting." },
            { day: 3, title: "Thekkady spice trail", description: "Periyar lake cruise and cardamom plantation walk." },
            { day: 4, title: "Alleppey houseboat", description: "Cruise the palm-fringed backwaters with karimeen lunch on board." },
            { day: 5, title: "Departure", description: "Sunrise on deck, then transfer to Kochi airport." },
        ],
    },
    {
        title: "Leh Ladakh Ultimate Road Expedition", destination: "Leh Ladakh", images: ["/images/leh_2.jpg", "/images/leh_ladakh.png"],
        price: 31000, duration: 8, category: "Adventure", hotels: [6], rating: 4.9,
        included: ["Inner-line permits", "Oxygen-equipped SUV", "Pangong lakeside camp", "Khardung La pass drive", "All breakfasts & dinners"],
        excluded: ["Flights to Leh", "Bike rental (optional add-on)"],
        travelPlan: [
            { day: 1, title: "Fly into Leh", description: "Full rest day at 11,500 ft — acclimatisation is mandatory." },
            { day: 2, title: "Leh heritage", description: "Shanti Stupa, Leh Palace and the bustling old bazaar." },
            { day: 3, title: "Sham Valley", description: "Magnetic Hill, Sangam confluence and Alchi monastery." },
            { day: 4, title: "Khardung La → Nubra", description: "Cross one of the world's highest motorable passes to sand dunes of Hunder." },
            { day: 5, title: "Turtuk village", description: "Balti culture at India's northernmost village on the Shyok." },
            { day: 6, title: "Pangong Tso", description: "The blue lake of 3 Idiots fame — overnight lakeside camp." },
            { day: 7, title: "Chang La return", description: "Marmot spotting, Thiksey monastery's rooftop prayer." },
            { day: 8, title: "Departure", description: "Sunrise flight over the Zanskar range." },
        ],
    },
    {
        title: "Royal Rajasthan Heritage Circuit", destination: "Rajasthan", images: ["/images/rajasthan_2.jpg", "/images/rajasthan.png"],
        price: 24500, duration: 7, category: "Cultural", hotels: [7], rating: 4.5,
        included: ["Heritage palace stay night", "Jaipur–Jodhpur–Udaipur cabs", "Thar desert safari + camp dinner", "All monument entries", "Daily breakfast"],
        excluded: ["Flights", "Camel ride tips"],
        travelPlan: [
            { day: 1, title: "Jaipur — the Pink City", description: "Hawa Mahal photo stop, City Palace and Chokhi Dhani dinner." },
            { day: 2, title: "Amber Fort", description: "Elephant-path ascent, Sheesh Mahal mirrors, Jal Mahal sunset." },
            { day: 3, title: "Jodhpur — the Blue City", description: "Mehrangarh ramparts and blue lanes of the old town." },
            { day: 4, title: "Osian desert night", description: "Dune bashing, folk dances and millet feast under the stars." },
            { day: 5, title: "Udaipur — city of lakes", description: "City Palace, Jagdish temple and a Lake Pichola boat ride." },
            { day: 6, title: "Kumbhalgarh detour", description: "The Great Wall of India and Ranakpur's marble Jain temple." },
            { day: 7, title: "Departure", description: "Miniature-painting souvenir stop and airport drop." },
        ],
    },
    {
        title: "Darjeeling & Gangtok Tea Trails", destination: "Sikkim & Darjeeling", images: ["/images/sikkim_darjeeling.png"],
        price: 16900, duration: 6, category: "Hill Station", hotels: [2], rating: 4.4,
        included: ["Toy train joyride", "Tiger Hill sunrise", "Tsomgo Lake permit & trip", "All transfers", "Breakfast & dinner"],
        excluded: ["Flights", "Nathula pass (optional)"],
        travelPlan: [
            { day: 1, title: "Bagdogra → Darjeeling", description: "Wind up through tea gardens to the Mall Road." },
            { day: 2, title: "Tiger Hill sunrise", description: "Kanchenjunga glowing gold, then the Himalayan Railway joyride." },
            { day: 3, title: "Tea estate day", description: "Pluck-and-brew session at Happy Valley; Peace Pagoda." },
            { day: 4, title: "Gangtok transfer", description: "Rangeet river valley drive, MG Marg evening." },
            { day: 5, title: "Tsomgo Lake & Baba Mandir", description: "Sacred glacial lake at 12,400 ft with yak rides." },
            { day: 6, title: "Departure", description: "Monastery blessing at Rumtek en route to the airport." },
        ],
    },
    {
        title: "Rishikesh Yoga & Ganga Aarti Escape", destination: "Uttarakhand", images: ["/images/uttarakhand.png"],
        price: 9800, duration: 4, category: "Domestic", hotels: [2], rating: 4.3,
        included: ["Riverside ashram stay", "Daily yoga & meditation", "White-water rafting (16 km)", "Triveni Ghat aarti", "Vegetarian meals"],
        excluded: ["Transport to Rishikesh", "Bungee jumping"],
        travelPlan: [
            { day: 1, title: "Arrival & evening aarti", description: "Check into the ashram; fire ceremony on the Ganges at dusk." },
            { day: 2, title: "Sunrise yoga + rafting", description: "Morning asanas, afternoon Grade III rapids from Shivpuri." },
            { day: 3, title: "Waterfall trek", description: "Neer Garh falls, Beatles Ashram murals and café hopping." },
            { day: 4, title: "Departure", description: "Final meditation session and checkout." },
        ],
    },
    {
        title: "Spiti Valley Overland Expedition", destination: "Spiti Valley", images: ["/images/spiti.png"],
        price: 27500, duration: 9, category: "Adventure", hotels: [6], rating: 4.7,
        included: ["4x4 convoy with lead captain", "Homestays + camps", "Key monastery visit", "Chandratal lake camp", "All meals on tour"],
        excluded: ["Reaching Shimla", "Personal trek gear"],
        travelPlan: [
            { day: 1, title: "Shimla staging", description: "Briefing dinner and vehicle checks." },
            { day: 2, title: "Kinnaur gateway", description: "Cliff-cut roads to Sangla's wooden temples." },
            { day: 3, title: "Chitkul", description: "India's last village before Tibet; Baspa river walks." },
            { day: 4, title: "Nako & Tabo", description: "1000-year-old murals in the 'Ajanta of the Himalayas'." },
            { day: 5, title: "Kaza & Key monastery", description: "Iconic hilltop gompa; highest post office at Hikkim." },
            { day: 6, title: "Langza & Komic", description: "Fossil hunting in villages above the clouds." },
            { day: 7, title: "Chandratal", description: "The moon lake — glacial blue perfection at 14,100 ft." },
            { day: 8, title: "Atal tunnel exit", description: "Descend through Lahaul to Manali's forests." },
            { day: 9, title: "Departure", description: "Farewell breakfast in Manali." },
        ],
    },
    {
        title: "Shimla Kasol Kasauli Backpacking", destination: "Himachal", images: ["/images/himachal.jpg"],
        price: 11500, duration: 5, category: "Hill Station", hotels: [2], rating: 4.2,
        included: ["Hostel + camp mix stay", "Kheerganga guided trek", "Bonfire nights", "Breakfasts"],
        excluded: ["Transport ex-Delhi", "Lunches"],
        travelPlan: [
            { day: 1, title: "Shimla ridge walk", description: "Colonial mall road, Jakhu temple monkeys." },
            { day: 2, title: "Kasol arrival", description: "Parvati riverside cafés and Israeli food trail." },
            { day: 3, title: "Kheerganga trek", description: "12 km through pine forests to hot springs at the top." },
            { day: 4, title: "Chalal & Tosh", description: "Village hopping and maggi points with valley views." },
            { day: 5, title: "Departure", description: "Kasauli sunset point en route home." },
        ],
    },
    {
        title: "Taj Mahal & Varanasi Spiritual Journey", destination: "Agra & Varanasi", images: ["/images/up.png"],
        price: 14200, duration: 5, category: "Cultural", hotels: [7], rating: 4.4,
        included: ["Taj sunrise entry", "Ganga aarti boat seat", "Sarnath excursion", "AC train between cities", "Breakfast daily"],
        excluded: ["Flights", "Guide tips"],
        travelPlan: [
            { day: 1, title: "Agra arrival", description: "Agra Fort and Mehtab Bagh's river-bank Taj view." },
            { day: 2, title: "Taj at dawn", description: "The marble glows pink at sunrise; Itmad-ud-Daulah after." },
            { day: 3, title: "Varanasi ghats", description: "Evening boat to the grand Dashashwamedh aarti." },
            { day: 4, title: "Sarnath & silk", description: "Buddha's first sermon site; weaving looms of Banarasi silk." },
            { day: 5, title: "Departure", description: "Sunrise boat with chai, then airport." },
        ],
    },
    {
        title: "Madurai–Rameswaram Temple Trail", destination: "South India", images: ["/images/south.jpg"],
        price: 13500, duration: 5, category: "Cultural", hotels: [5], rating: 4.1,
        included: ["Meenakshi temple guided darshan", "Pamban bridge stop", "Dhanushkodi jeep ride", "AC cab", "Breakfast"],
        excluded: ["Flights", "Special pooja fees"],
        travelPlan: [
            { day: 1, title: "Madurai arrival", description: "Thousand-pillar hall and the night ceremony at Meenakshi." },
            { day: 2, title: "Palace & markets", description: "Thirumalai Nayak palace, banana market lanes." },
            { day: 3, title: "Rameswaram", description: "Across the iconic Pamban sea bridge to the island temple." },
            { day: 4, title: "Dhanushkodi ghost town", description: "Land's-end sands where the Bay meets the Indian Ocean." },
            { day: 5, title: "Departure", description: "Beach sunrise and drop at Madurai airport." },
        ],
    },
    {
        title: "Maldives Overwater Luxury Retreat", destination: "Maldives", images: ["/images/maldives_2.jpg", "/images/maldives.jpg"],
        price: 89000, duration: 5, category: "Luxury", hotels: [8], rating: 4.9,
        included: ["Return seaplane transfers", "Overwater villa with pool", "All-inclusive dining", "Sunset dolphin cruise", "Snorkelling gear"],
        excluded: ["International flights", "Scuba certification"],
        travelPlan: [
            { day: 1, title: "Seaplane arrival", description: "Champagne check-in over turquoise lagoons." },
            { day: 2, title: "House reef day", description: "Snorkel with turtles right off your villa deck." },
            { day: 3, title: "Sandbank picnic", description: "Private castaway lunch on a vanishing sandbar." },
            { day: 4, title: "Spa & dolphin sunset", description: "Overwater massage, then spinner dolphins at golden hour." },
            { day: 5, title: "Departure", description: "Floating breakfast finale." },
        ],
    },
    {
        title: "Dubai Luxury City & Desert Safari", destination: "Dubai", images: ["/images/dubai.avif", "/images/dubai.png"],
        price: 52000, duration: 5, category: "Luxury", hotels: [9], rating: 4.6,
        included: ["Burj Khalifa 124F entry", "Premium desert safari + BBQ", "Dhow cruise dinner", "Visa & transfers", "Breakfast"],
        excluded: ["International flights", "Theme park add-ons"],
        travelPlan: [
            { day: 1, title: "Marina arrival", description: "Dhow cruise dinner with skyline views." },
            { day: 2, title: "Modern Dubai", description: "Burj Khalifa at sunset, Dubai Mall fountains." },
            { day: 3, title: "Desert safari", description: "Dune bashing, sandboarding, falconry and BBQ camp." },
            { day: 4, title: "Old Dubai", description: "Abra ride across the creek, gold and spice souks." },
            { day: 5, title: "Departure", description: "Last-minute mall run and airport transfer." },
        ],
    },
    {
        title: "Bali Honeymoon — Ubud & Uluwatu", destination: "Bali", images: ["/images/bali.avif", "/images/bali.png"],
        price: 58999, duration: 7, category: "Luxury", hotels: [10], rating: 4.8,
        included: ["Private pool villa", "Floating breakfast", "Nusa Penida day cruise", "Couple spa ritual", "Airport transfers"],
        excluded: ["International flights", "Visa on arrival"],
        travelPlan: [
            { day: 1, title: "Arrival in Ubud", description: "Flower bath welcome in your jungle villa." },
            { day: 2, title: "Tegalalang & swings", description: "Rice-terrace sunrise, jungle swing photos, luwak coffee." },
            { day: 3, title: "Temple day", description: "Tirta Empul purification and Tanah Lot sunset." },
            { day: 4, title: "Nusa Penida", description: "Kelingking cliff, Angel's Billabong and manta point." },
            { day: 5, title: "Uluwatu move", description: "Clifftop resorts, Kecak fire dance at dusk." },
            { day: 6, title: "Beach clubs", description: "Melasti beach day and a Sundays-style club sunset." },
            { day: 7, title: "Departure", description: "Couple massage before the night flight." },
        ],
    },
    {
        title: "Thailand Island Hopper — Phuket & Krabi", destination: "Thailand", images: ["/images/thailand.avif", "/images/thailand.png"],
        price: 38500, duration: 6, category: "Beach", hotels: [11], rating: 4.5,
        included: ["Phi Phi speedboat tour", "4-island Krabi trip", "Patong beachfront stay", "Daily breakfast", "All transfers"],
        excluded: ["International flights", "National park fees"],
        travelPlan: [
            { day: 1, title: "Phuket arrival", description: "Bangla road buzz and beachfront check-in." },
            { day: 2, title: "Phi Phi islands", description: "Maya Bay, monkey beach and snorkelling in jade water." },
            { day: 3, title: "Big Buddha & old town", description: "Sino-Portuguese lanes and viewpoint sunsets." },
            { day: 4, title: "Krabi transfer", description: "Railay's limestone cliffs by longtail boat." },
            { day: 5, title: "4-island tour", description: "Tup, Chicken, Poda islands and Phra Nang cave beach." },
            { day: 6, title: "Departure", description: "Ao Nang massage morning, fly home." },
        ],
    },
    {
        title: "Singapore Family Fun — Sentosa & Gardens", destination: "Singapore", images: ["/images/singapore_2.jpg", "/images/singapore.png"],
        price: 46000, duration: 5, category: "Family", hotels: [12], rating: 4.4,
        included: ["Universal Studios pass", "Gardens by the Bay + Skyway", "Sentosa cable car", "City tour", "Breakfast"],
        excluded: ["International flights", "Night Safari (optional)"],
        travelPlan: [
            { day: 1, title: "Arrival & Marina Bay", description: "Spectra light show over the water." },
            { day: 2, title: "Universal Studios", description: "Transformers to Puss in Boots — full ride day." },
            { day: 3, title: "Gardens by the Bay", description: "Cloud Forest waterfall and the Supertree grove glow." },
            { day: 4, title: "Sentosa island", description: "Cable car, SEA Aquarium and Siloso beach." },
            { day: 5, title: "Departure", description: "Jewel's rain vortex at Changi before boarding." },
        ],
    },
    {
        title: "Vietnam Explorer — Hanoi to Ha Long", destination: "Vietnam", images: ["/images/vietnam_2.jpg", "/images/vietnam.png"],
        price: 42500, duration: 7, category: "International", hotels: [11], rating: 4.5,
        included: ["Ha Long overnight cruise", "Ninh Binh day trip", "Hanoi street-food tour", "Internal transfers", "Breakfast + cruise meals"],
        excluded: ["International flights", "Visa"],
        travelPlan: [
            { day: 1, title: "Hanoi old quarter", description: "Egg coffee, train street and the night market." },
            { day: 2, title: "City icons", description: "Hoan Kiem lake, Temple of Literature, water puppets." },
            { day: 3, title: "Ha Long Bay cruise", description: "Kayak through karst caves; squid fishing at night." },
            { day: 4, title: "Sunrise tai chi", description: "Surprise cave visit, brunch cruise back." },
            { day: 5, title: "Ninh Binh", description: "Tam Coc sampan ride through rice-paddy canyons." },
            { day: 6, title: "Incense & silk villages", description: "Craft workshops on Hanoi's outskirts." },
            { day: 7, title: "Departure", description: "Banh mi breakfast, airport transfer." },
        ],
    },
    {
        title: "Malaysia Twin City — KL & Langkawi", destination: "Malaysia", images: ["/images/malaysia_2.jpg", "/images/malaysia.png"],
        price: 35500, duration: 6, category: "Family", hotels: [12], rating: 4.2,
        included: ["Petronas Towers entry", "Langkawi cable car", "Island-hopping boat", "Domestic flight KL–Langkawi", "Breakfast"],
        excluded: ["International flights", "Duty-free shopping"],
        travelPlan: [
            { day: 1, title: "KL arrival", description: "Twin towers at night, Jalan Alor food street." },
            { day: 2, title: "City & caves", description: "Batu Caves' rainbow steps, Merdeka square." },
            { day: 3, title: "Fly to Langkawi", description: "Cenang beach sunset and night market." },
            { day: 4, title: "Sky bridge", description: "Cable car above the rainforest to the curved bridge." },
            { day: 5, title: "Island hopping", description: "Eagle feeding, Pregnant Maiden lake swim." },
            { day: 6, title: "Departure", description: "Chocolate-and-perfume duty-free run." },
        ],
    },
    {
        title: "Japan Golden Route — Tokyo, Kyoto, Osaka", destination: "Japan", images: ["/images/japan_2.jpg", "/images/japan.jpg"],
        price: 115000, duration: 8, category: "International", hotels: [13], rating: 4.9,
        included: ["7-day JR rail pass", "Tokyo + Kyoto guided days", "Shinkansen reserved seats", "Breakfast", "Pocket WiFi"],
        excluded: ["International flights", "Theme parks"],
        travelPlan: [
            { day: 1, title: "Tokyo arrival", description: "Shibuya crossing and izakaya alley dinner." },
            { day: 2, title: "Classic Tokyo", description: "Senso-ji, Meiji shrine, Harajuku and teamLab." },
            { day: 3, title: "Mt Fuji day", description: "Chureito pagoda view and Lake Kawaguchi onsen." },
            { day: 4, title: "Bullet to Kyoto", description: "Fushimi Inari's 10,000 red gates at dusk." },
            { day: 5, title: "Kyoto classics", description: "Kinkaku-ji gold, Arashiyama bamboo, geisha district." },
            { day: 6, title: "Nara deer park", description: "Todai-ji's giant Buddha and bowing deer." },
            { day: 7, title: "Osaka", description: "Dotonbori neon, castle grounds, okonomiyaki class." },
            { day: 8, title: "Departure", description: "Kansai airport via rapid express." },
        ],
    },
    {
        title: "Paris & Swiss Alps Romance", destination: "Paris & France", images: ["/images/paris.avif", "/images/france.png"],
        price: 145000, duration: 9, category: "Luxury", hotels: [13], rating: 4.8,
        included: ["Eiffel summit access", "Seine dinner cruise", "TGV Paris–Geneva", "Interlaken 3 nights", "Jungfraujoch excursion", "Breakfast"],
        excluded: ["International flights", "Schengen visa"],
        travelPlan: [
            { day: 1, title: "Bonjour Paris", description: "Trocadéro golden hour beneath the Iron Lady." },
            { day: 2, title: "Louvre & Montmartre", description: "Mona Lisa morning, Sacré-Cœur sunset." },
            { day: 3, title: "Versailles", description: "Hall of Mirrors and the musical gardens." },
            { day: 4, title: "Seine cruise", description: "Free café day; candlelit dinner afloat." },
            { day: 5, title: "TGV to the Alps", description: "Vineyard views into Interlaken's lake valley." },
            { day: 6, title: "Jungfraujoch", description: "Top of Europe — ice palace at 11,300 ft." },
            { day: 7, title: "Lauterbrunnen", description: "72 waterfalls valley and cliffside villages." },
            { day: 8, title: "Lake Brienz", description: "Paddle-steamer cruise and chocolate workshop." },
            { day: 9, title: "Departure", description: "Zurich transfer for the flight home." },
        ],
    },
    {
        title: "Swiss Alps Winter Wonderland", destination: "Switzerland", images: ["/images/switzerland.avif"],
        price: 125000, duration: 7, category: "Luxury", hotels: [13], rating: 4.7,
        included: ["Glacier Express ride", "Zermatt Matterhorn day", "Ski pass (2 days)", "Swiss travel pass", "Breakfast & fondue night"],
        excluded: ["International flights", "Ski gear rental"],
        travelPlan: [
            { day: 1, title: "Zurich arrival", description: "Old town stroll and lake promenade." },
            { day: 2, title: "Lucerne", description: "Chapel bridge, Mt Pilatus golden round trip." },
            { day: 3, title: "Glacier Express", description: "The world's slowest express — 291 bridges of wow." },
            { day: 4, title: "Zermatt", description: "Gornergrat railway facing the Matterhorn." },
            { day: 5, title: "Ski day", description: "Beginner slopes or snowshoe trails — your pick." },
            { day: 6, title: "Interlaken", description: "Paragliding over two lakes (optional) and Harder Kulm." },
            { day: 7, title: "Departure", description: "Swiss chocolate haul at Zurich airport." },
        ],
    },
    {
        title: "Greek Island Odyssey — Athens & Santorini", destination: "Greece", images: ["/images/greece_2.jpg", "/images/greece.jpg"],
        price: 98000, duration: 7, category: "International", hotels: [9], rating: 4.7,
        included: ["Acropolis guided tour", "Ferry to Santorini", "Caldera-view suite", "Oia sunset cruise", "Breakfast"],
        excluded: ["International flights", "Schengen visa"],
        travelPlan: [
            { day: 1, title: "Athens arrival", description: "Plaka tavernas beneath the lit Acropolis." },
            { day: 2, title: "Ancient Athens", description: "Parthenon, Agora and the new museum." },
            { day: 3, title: "Ferry to Santorini", description: "Blue domes of Oia from your caldera balcony." },
            { day: 4, title: "Volcano cruise", description: "Hot springs swim and Thirassia lunch." },
            { day: 5, title: "Wine & beaches", description: "Assyrtiko tasting; red and black sand beaches." },
            { day: 6, title: "Free island day", description: "ATV around Pyrgos village or cliff infinity pools." },
            { day: 7, title: "Departure", description: "Fly out over the Aegean." },
        ],
    },
    {
        title: "Turkey Delight — Istanbul & Cappadocia", destination: "Turkey", images: ["/images/turkey_2.jpg", "/images/turkey.jpg"],
        price: 72000, duration: 7, category: "Cultural", hotels: [9], rating: 4.6,
        included: ["Hot-air balloon sunrise", "Cave hotel stay", "Hagia Sophia & Blue Mosque tour", "Domestic flight", "Breakfast"],
        excluded: ["International flights", "Turkish bath (optional)"],
        travelPlan: [
            { day: 1, title: "Istanbul arrival", description: "Bosphorus ferry at sunset between two continents." },
            { day: 2, title: "Sultanahmet", description: "Hagia Sophia, Blue Mosque, Basilica Cistern." },
            { day: 3, title: "Bazaars & palace", description: "Topkapi treasures and Grand Bazaar haggling." },
            { day: 4, title: "Fly to Cappadocia", description: "Göreme's fairy chimneys, cave suite check-in." },
            { day: 5, title: "Balloon sunrise", description: "A hundred balloons over the valleys — bucket-list stuff." },
            { day: 6, title: "Underground city", description: "Derinkuyu's 8 levels and pottery in Avanos." },
            { day: 7, title: "Departure", description: "Sunrise from the hotel terrace, fly home." },
        ],
    },
    {
        title: "Egypt Pharaohs & Nile Cruise", destination: "Egypt", images: ["/images/egypt_2.jpg", "/images/egypt.jpg"],
        price: 85000, duration: 8, category: "Cultural", hotels: [9], rating: 4.5,
        included: ["Giza pyramids + Sphinx tour", "3-night Nile cruise (full board)", "Valley of the Kings", "Abu Simbel excursion", "Egyptologist guide"],
        excluded: ["International flights", "Visa on arrival"],
        travelPlan: [
            { day: 1, title: "Cairo arrival", description: "First glimpse of the pyramids at sunset." },
            { day: 2, title: "Giza plateau", description: "Great Pyramid interior and the enigmatic Sphinx." },
            { day: 3, title: "Egyptian Museum", description: "Tutankhamun's gold mask, then fly to Aswan." },
            { day: 4, title: "Abu Simbel", description: "Ramses II's colossal cliff temples." },
            { day: 5, title: "Nile sailing", description: "Kom Ombo's crocodile temple by evening light." },
            { day: 6, title: "Edfu", description: "Horus temple by horse carriage; deck sunset tea." },
            { day: 7, title: "Luxor", description: "Valley of the Kings and Karnak's pillared forest." },
            { day: 8, title: "Departure", description: "Hot-air balloon option before flying out." },
        ],
    },
    {
        title: "New York City Winter Lights", destination: "New York", images: ["/images/newyork_2.jpg", "/images/new_york.jpg"],
        price: 135000, duration: 6, category: "International", hotels: [13], rating: 4.4,
        included: ["Top of the Rock entry", "Broadway show ticket", "Statue of Liberty ferry", "Metro pass", "Breakfast"],
        excluded: ["International flights", "US visa"],
        travelPlan: [
            { day: 1, title: "Manhattan arrival", description: "Times Square's neon baptism." },
            { day: 2, title: "Icons day", description: "Liberty ferry, Wall Street, Brooklyn Bridge walk." },
            { day: 3, title: "Museums & park", description: "The Met morning, Central Park skate afternoon." },
            { day: 4, title: "Broadway night", description: "SoHo shopping and a marquee musical." },
            { day: 5, title: "High Line & Chelsea", description: "Elevated gardens, market food crawl, Rockefeller lights." },
            { day: 6, title: "Departure", description: "Fifth Avenue farewell and JFK transfer." },
        ],
    },
    {
        title: "Australia East Coast — Sydney & Cairns", destination: "Australia", images: ["/images/australia_2.jpg", "/images/australia.jpg"],
        price: 165000, duration: 9, category: "Wildlife", hotels: [13], rating: 4.6,
        included: ["Great Barrier Reef cruise + snorkel", "Sydney Opera House tour", "Blue Mountains day", "Domestic flight", "Breakfast"],
        excluded: ["International flights", "Australian visa"],
        travelPlan: [
            { day: 1, title: "Sydney arrival", description: "Harbour walk from the Rocks to the Opera House." },
            { day: 2, title: "Bondi to Manly", description: "Coastal cliffs, surf lessons and ferry sunsets." },
            { day: 3, title: "Blue Mountains", description: "Three Sisters, scenic railway and koala park." },
            { day: 4, title: "Fly to Cairns", description: "Esplanade lagoon and night markets." },
            { day: 5, title: "Great Barrier Reef", description: "Outer-reef pontoon — snorkel with turtles and parrotfish." },
            { day: 6, title: "Daintree rainforest", description: "Cape Tribulation where reef meets jungle; croc cruise." },
            { day: 7, title: "Kuranda railway", description: "Skyrail over the canopy, butterfly sanctuary." },
            { day: 8, title: "Free dive day", description: "Optional intro dive or waterfall circuit." },
            { day: 9, title: "Departure", description: "Reef-safe souvenirs and homeward flight." },
        ],
    },
    {
        title: "South Africa Safari & Cape Town", destination: "South Africa", images: ["/images/south_africa_2.jpg", "/images/south_africa.png"],
        price: 155000, duration: 8, category: "Wildlife", hotels: [13], rating: 4.8,
        included: ["Kruger 4 game drives", "Table Mountain cableway", "Cape Peninsula tour", "Winelands tasting", "Breakfast + safari meals"],
        excluded: ["International flights", "Gratuities"],
        travelPlan: [
            { day: 1, title: "Cape Town arrival", description: "V&A Waterfront dinner beneath Table Mountain." },
            { day: 2, title: "Table Mountain", description: "Rotating cableway up; Bo-Kaap's rainbow lanes." },
            { day: 3, title: "Cape Peninsula", description: "Chapman's Peak drive, penguins at Boulders Beach." },
            { day: 4, title: "Winelands", description: "Stellenbosch estates and franschhoek tram." },
            { day: 5, title: "Fly to Kruger", description: "Afternoon game drive — first Big Five sightings." },
            { day: 6, title: "Full safari day", description: "Dawn and dusk drives with bush dinner." },
            { day: 7, title: "Walking safari", description: "Track rhino on foot with armed rangers." },
            { day: 8, title: "Departure", description: "Final sunrise drive, fly home from Johannesburg." },
        ],
    },
];

// ── Runner ────────────────────────────────────────────────────
const seed = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("🌱  Connected. Seeding WanderHub…");

        // 1. Wipe collections (keep any real users other than seeded demo pair)
        await Promise.all([
            Destination.deleteMany({}),
            Hotel.deleteMany({}),
            Package.deleteMany({}),
            Booking.deleteMany({}),
            Review.deleteMany({}),
            Notification.deleteMany({}),
            User.deleteMany({ email: { $in: ["admin@wanderhub.com", "demo@wanderhub.com"] } }),
        ]);

        // 2. Users (password hashing via model pre-save hook)
        const [admin, demo] = await User.create([
            { name: "WanderHub Admin", email: "admin@wanderhub.com", password: "admin123", role: "admin", isVerified: true, phone: "9876543210" },
            { name: "Demo Traveller", email: "demo@wanderhub.com", password: "demo123", role: "user", isVerified: true, phone: "9123456780" },
        ]);
        console.log("👤  Users: admin@wanderhub.com/admin123 · demo@wanderhub.com/demo123");

        // 3. Destinations
        const destDocs = await Destination.insertMany(DESTINATIONS);
        const destByName = Object.fromEntries(destDocs.map((d) => [d.name, d._id]));
        console.log(`🌍  Destinations: ${destDocs.length}`);

        // 4. Hotels
        const hotelDocs = await Hotel.insertMany(HOTELS);
        console.log(`🏨  Hotels: ${hotelDocs.length}`);

        // 5. Packages
        const pkgDocs = await Package.insertMany(
            PACKAGES.map((p) => ({
                title: p.title,
                destinationId: destByName[p.destination],
                images: p.images,
                price: p.price,
                duration: p.duration,
                category: p.category,
                included: p.included,
                excluded: p.excluded,
                travelPlan: p.travelPlan,
                hotelIds: p.hotels.map((i) => hotelDocs[i]._id),
                rating: p.rating,
                reviewCount: 0,
                isActive: true,
            }))
        );
        console.log(`🧳  Packages: ${pkgDocs.length}`);

        // 6. Bookings — spread across the last 12 months for analytics
        const bookings = [];
        const now = new Date();
        for (let m = 11; m >= 0; m--) {
            const perMonth = 2 + ((11 - m) % 4); // 2..5 rising trend
            for (let i = 0; i < perMonth; i++) {
                const pkg = pkgDocs[(m * 7 + i * 3) % pkgDocs.length];
                const hotelId = pkg.hotelIds[0] ?? null;
                const created = new Date(now.getFullYear(), now.getMonth() - m, 3 + i * 6, 12);
                const adults = 1 + ((m + i) % 3);
                const children = (m + i) % 2;
                const perPerson = pkg.price;
                const status = m === 0 ? "confirmed" : (m + i) % 7 === 3 ? "cancelled" : "completed";
                const total = Math.round(perPerson * adults + perPerson * 0.5 * children);
                bookings.push({
                    bookingRef: `WH-S${String(m).padStart(2, "0")}${String(i)}${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
                    userId: demo._id,
                    packageId: pkg._id,
                    hotelId,
                    travelDate: new Date(created.getTime() + 21 * 24 * 3600 * 1000),
                    adults,
                    children,
                    contactName: demo.name,
                    contactEmail: demo.email,
                    contactPhone: "9123456780",
                    pricePerPerson: perPerson,
                    hotelSurcharge: 0,
                    totalPrice: total,
                    status,
                    // Historical bookings are settled; cancelled ones were refunded.
                    // Ids follow the Razorpay shape used by the mock gateway.
                    payment: {
                        status: status === "cancelled" ? "refunded" : "paid",
                        method: ["card", "upi", "netbanking", "wallet"][(m + i) % 4],
                        orderId: `order_seed${String(m).padStart(2, "0")}${i}`,
                        paymentId: `pay_seed${String(m).padStart(2, "0")}${i}`,
                        signature: null,      // seeded, not gateway-signed
                        amount: total * 100,  // paise
                        paidAt: created,
                        isMock: true,
                    },
                    createdAt: created,
                    updatedAt: created,
                });
            }
        }
        await Booking.insertMany(bookings);
        console.log(`📅  Bookings: ${bookings.length} (12-month spread)`);

        // 7. Reviews from the demo user on a spread of packages
        const reviewTexts = [
            [5, "Absolutely flawless — every transfer was on time and the hotels were stunning."],
            [4, "Great itinerary and helpful trip captain. Food options could be broader."],
            [5, "The sunrise moments alone were worth every rupee. Booking again!"],
            [4, "Well organised, family-friendly pacing, lovely stays."],
            [3, "Good trip overall, though one hotel didn't match the photos."],
            [5, "WanderHub's team handled a flight delay brilliantly. Highly recommend."],
        ];
        const reviewedPkgs = pkgDocs.filter((_, i) => i % 2 === 0).slice(0, 12);
        for (let i = 0; i < reviewedPkgs.length; i++) {
            const [rating, comment] = reviewTexts[i % reviewTexts.length];
            // Reviews are unique per (user, package); use admin for odd rows
            const reviewer = i % 3 === 2 ? admin : demo;
            await Review.create({
                userId: reviewer._id,
                packageId: reviewedPkgs[i]._id,
                rating,
                comment,
            });
            await Review.recalcPackageRating(reviewedPkgs[i]._id);
        }
        console.log(`⭐  Reviews: ${reviewedPkgs.length} (ratings recalculated)`);

        // 8. A welcome notification for the demo user
        await Notification.create({
            userId: demo._id,
            type: "welcome",
            title: "Welcome to WanderHub! 🎉",
            message: "Your demo account is ready. Explore packages and try booking a trip.",
            link: "/packages",
        });

        console.log("\n✅  Seed complete!\n");
        process.exit(0);
    } catch (err) {
        console.error("❌  Seed failed:", err);
        process.exit(1);
    }
};

seed();
