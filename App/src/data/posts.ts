import { ImageSourcePropType } from "react-native";

export type CivicPost = {
  id: number;
  postedBy: string;
  avatar: ImageSourcePropType;
  category: string;
  time: string;
  city: string;
  state: string;
  ward: string;
  landmark: string;
  department: string;
  status: "Open" | "In review" | "Resolved";
  image: ImageSourcePropType;
  description: string;
  upvotes: number;
};

let nextPostId = 500;

export const addNewCivicPost = (
  draft: Partial<CivicPost> & {
    category: string;
    city: string;
    ward: string;
    landmark: string;
    description: string;
  }
) => {
  const newPost: CivicPost = {
    id: nextPostId++,
    postedBy: draft.postedBy ?? "Community member",
    avatar: draft.avatar ?? { uri: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80" },
    category: draft.category,
    time: "Just now",
    city: draft.city,
    state: draft.state ?? "Maharashtra",
    ward: draft.ward,
    landmark: draft.landmark,
    department: draft.department ?? "Local civic team",
    status: draft.status ?? "Open",
    image: draft.image ?? require("../../assets/images/pothole.jpg"),
    description: draft.description,
    upvotes: draft.upvotes ?? 1,
  };

  posts.push(newPost);
  return newPost;
};

const initialPosts: CivicPost[] = [
  {
    id: 1,
    postedBy: "Aarav Mehta",
    avatar: { uri: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80" },
    category: "Roads",
    time: "2h ago",
    city: "Pune",
    state: "Maharashtra",
    ward: "Aundh-Baner Ward",
    landmark: "Near Baner Road bus stop",
    department: "Pune Municipal Corporation",
    status: "Open",
    image: require("../../assets/images/pothole.jpg"),
    description: "A deep pothole has formed near the Baner Road bus stop. It is becoming dangerous for two-wheelers and pedestrians during peak office hours.",
    upvotes: 126,
  },
  {
    id: 2,
    postedBy: "Priya Singh",
    avatar: { uri: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=80" },
    category: "Streetlights",
    time: "4h ago",
    city: "Bengaluru",
    state: "Karnataka",
    ward: "Jayanagar Ward",
    landmark: "9th Block, 36th Cross",
    department: "BESCOM / BBMP",
    status: "In review",
    image: { uri: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=900&q=80" },
    description: "Three streetlights are not working near the 9th Block park, leaving the lane dark for residents returning home after sunset.",
    upvotes: 98,
  },
  {
    id: 3,
    postedBy: "Rohan Verma",
    avatar: { uri: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80" },
    category: "Drainage",
    time: "6h ago",
    city: "Mumbai",
    state: "Maharashtra",
    ward: "Dadar-Shivaji Park Ward",
    landmark: "Hindu Colony lane 4",
    department: "BMC Storm Water Department",
    status: "Open",
    image: { uri: "https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?auto=format&fit=crop&w=900&q=80" },
    description: "The storm-water drain is blocked and water is collecting across the lane after every shower, making access difficult for residents.",
    upvotes: 84,
  },
  {
    id: 4,
    postedBy: "Ananya Iyer",
    avatar: { uri: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80" },
    category: "Parks",
    time: "8h ago",
    city: "Chennai",
    state: "Tamil Nadu",
    ward: "Adyar Ward",
    landmark: "Besant Nagar beach park",
    department: "Greater Chennai Corporation",
    status: "In review",
    image: { uri: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80" },
    description: "The drinking-water tap in the neighbourhood park has been out of service for a week and needs attention before the weekend rush.",
    upvotes: 64,
  },
  {
    id: 5,
    postedBy: "Kabir Khan",
    avatar: { uri: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&q=80" },
    category: "Public Space",
    time: "1d ago",
    city: "New Delhi",
    state: "Delhi",
    ward: "Hauz Khas Ward",
    landmark: "Near Green Park Metro Gate 2",
    department: "MCD South Zone",
    status: "Open",
    image: { uri: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=80" },
    description: "A fallen branch is blocking the footpath near Green Park Metro and forcing people to walk beside moving traffic.",
    upvotes: 73,
  },
  {
    id: 6,
    postedBy: "Meera Nair",
    avatar: { uri: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=160&q=80" },
    category: "Waste",
    time: "1d ago",
    city: "Kochi",
    state: "Kerala",
    ward: "Vyttila Ward",
    landmark: "Vyttila Junction service road",
    department: "Kochi Corporation",
    status: "In review",
    image: { uri: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=900&q=80" },
    description: "Community bins have been overflowing for two days near the service road, causing a sanitation issue for nearby shops and homes.",
    upvotes: 56,
  },
  {
    id: 7,
    postedBy: "Vikram Das",
    avatar: { uri: "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&w=160&q=80" },
    category: "Water Supply",
    time: "2d ago",
    city: "Hyderabad",
    state: "Telangana",
    ward: "Madhapur Ward",
    landmark: "100 Feet Road, Ayyappa Society",
    department: "Hyderabad Metropolitan Water Supply",
    status: "Open",
    image: { uri: "https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=900&q=80" },
    description: "A leaking water pipeline has flooded the service lane and is wasting water every morning near the Ayyappa Society entrance.",
    upvotes: 112,
  },
  {
    id: 8,
    postedBy: "Ishita Rao",
    avatar: { uri: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=160&q=80" },
    category: "Traffic",
    time: "2d ago",
    city: "Ahmedabad",
    state: "Gujarat",
    ward: "Navrangpura Ward",
    landmark: "Commerce Six Roads crossing",
    department: "Ahmedabad Traffic Police",
    status: "In review",
    image: { uri: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=900&q=80" },
    description: "The pedestrian signal is out of sync with traffic lights at the crossing, making it difficult for schoolchildren to cross safely.",
    upvotes: 91,
  },
  {
    id: 9,
    postedBy: "Sana Sheikh",
    avatar: { uri: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=160&q=80" },
    category: "Public Toilets",
    time: "3d ago",
    city: "Jaipur",
    state: "Rajasthan",
    ward: "Malviya Nagar Ward",
    landmark: "Jawahar Circle entrance",
    department: "Jaipur Heritage Municipal Corporation",
    status: "Open",
    image: { uri: "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=80" },
    description: "The public toilet near Jawahar Circle has no water supply and needs cleaning before the evening visitor rush.",
    upvotes: 47,
  },
  {
    id: 10,
    postedBy: "Nikhil Patil",
    avatar: { uri: "https://images.unsplash.com/photo-1504257432389-52343af06ae3?auto=format&fit=crop&w=160&q=80" },
    category: "Footpaths",
    time: "3d ago",
    city: "Nagpur",
    state: "Maharashtra",
    ward: "Dharampeth Ward",
    landmark: "West High Court Road",
    department: "Nagpur Municipal Corporation",
    status: "Resolved",
    image: { uri: "https://images.unsplash.com/photo-1518005020951-ecca485997f8?auto=format&fit=crop&w=900&q=80" },
    description: "The broken footpath tiles outside the market have been replaced, restoring a safe walking route for residents.",
    upvotes: 38,
  },
];

export const profiles: Record<string, { bio: string; upvotesGiven: number; resolvedCases: number }> = {
  "Aarav Mehta": { bio: "Better streets begin with people who care enough to speak up.", upvotesGiven: 42, resolvedCases: 10 },
  "Priya Singh": { bio: "Every safe, well-lit street makes a neighbourhood feel more like home.", upvotesGiven: 67, resolvedCases: 9 },
  "Rohan Verma": { bio: "Small civic actions today can prevent bigger problems tomorrow.", upvotesGiven: 31, resolvedCases: 8 },
  "Ananya Iyer": { bio: "Public spaces belong to everyone, so everyone should help protect them.", upvotesGiven: 54, resolvedCases: 7 },
  "Kabir Khan": { bio: "A clean and accessible city is built one responsible report at a time.", upvotesGiven: 28, resolvedCases: 6 },
  "Meera Nair": { bio: "Listening to the community is the first step toward lasting change.", upvotesGiven: 73, resolvedCases: 5 },
  "Vikram Das": { bio: "Good water, good roads, and good governance start with visibility.", upvotesGiven: 46, resolvedCases: 4 },
  "Ishita Rao": { bio: "Safer crossings create more confident communities.", upvotesGiven: 61, resolvedCases: 3 },
  "Sana Sheikh": { bio: "Dignity in public spaces should be a basic promise to every citizen.", upvotesGiven: 35, resolvedCases: 2 },
  "Nikhil Patil": { bio: "A better city is the result of neighbours showing up for one another.", upvotesGiven: 49, resolvedCases: 1 },
};

const additionalPosts: CivicPost[] = [
  {
    ...initialPosts[0],
    id: 11,
    category: "Footpaths",
    time: "3d ago",
    landmark: "Near Aundh ITI Road",
    status: "In review",
    description: "The footpath outside the local clinic is broken and difficult to use for senior citizens and wheelchair users.",
    upvotes: 88,
  },
  {
    ...initialPosts[1],
    id: 12,
    category: "Traffic",
    time: "5d ago",
    landmark: "Jayanagar 4th Block market",
    status: "Resolved",
    description: "The pedestrian crossing near the market needed fresh paint, and the markings have now been restored.",
    upvotes: 76,
  },
  {
    ...initialPosts[2],
    id: 13,
    category: "Waste",
    time: "4d ago",
    landmark: "Dadar vegetable market",
    status: "In review",
    description: "Waste collection is delayed near the market, leaving bags on the footpath and blocking the evening walking route.",
    upvotes: 59,
  },
  {
    ...initialPosts[3],
    id: 14,
    category: "Roads",
    time: "6d ago",
    landmark: "Besant Nagar 2nd Avenue",
    status: "Open",
    description: "A loose manhole cover is making the lane unsafe for two-wheelers and needs urgent repair.",
    upvotes: 81,
  },
  {
    ...initialPosts[4],
    id: 15,
    category: "Streetlights",
    time: "6d ago",
    landmark: "Green Park community lane",
    status: "Resolved",
    description: "The streetlight outside the community lane was repaired after residents reported poor visibility at night.",
    upvotes: 69,
  },
  {
    ...initialPosts[5],
    id: 16,
    category: "Drainage",
    time: "7d ago",
    landmark: "Vyttila Mobility Hub road",
    status: "Open",
    description: "A clogged drain is causing water to collect beside the bus stop and needs cleaning before the next heavy rain.",
    upvotes: 52,
  },
  {
    ...initialPosts[6],
    id: 17,
    category: "Roads",
    time: "8d ago",
    landmark: "Madhapur Image Gardens Road",
    status: "Resolved",
    description: "A section of uneven road near the school gate has been resurfaced after repeated reports from local families.",
    upvotes: 104,
  },
  {
    ...initialPosts[7],
    id: 18,
    category: "Footpaths",
    time: "9d ago",
    landmark: "Navrangpura university lane",
    status: "Open",
    description: "Street vendors and parked scooters are blocking the footpath outside the university entrance during peak hours.",
    upvotes: 63,
  },
  {
    ...initialPosts[8],
    id: 19,
    category: "Waste",
    time: "10d ago",
    landmark: "Malviya Nagar market road",
    status: "Resolved",
    description: "The community collection point has been cleaned and a regular pickup schedule is now displayed for residents.",
    upvotes: 57,
  },
  {
    ...initialPosts[9],
    id: 20,
    category: "Parks",
    time: "11d ago",
    landmark: "Dharampeth garden entrance",
    status: "In review",
    description: "The garden gate ramp needs repair so parents with prams and residents with mobility needs can enter easily.",
    upvotes: 44,
  },
];

const areaExpansionPosts: CivicPost[] = [
  { ...initialPosts[0], id: 21, city: "Pune", ward: "Kothrud Ward", landmark: "Paud Road junction", time: "12d ago", status: "Resolved", description: "The zebra crossing near the school gate was faded and has now been repainted for safer morning crossings.", upvotes: 118 },
  { ...initialPosts[1], id: 22, city: "Bengaluru", ward: "Koramangala Ward", landmark: "8th Main, Koramangala", time: "12d ago", status: "Open", description: "The footpath is narrowed by broken paving stones outside the market and needs a safer walking surface.", upvotes: 72 },
  { ...initialPosts[2], id: 23, city: "Mumbai", ward: "Andheri East Ward", landmark: "Marol service lane", time: "13d ago", status: "Resolved", description: "A blocked drain near the service lane was cleared after rainwater began collecting outside nearby homes.", upvotes: 109 },
  { ...initialPosts[3], id: 24, city: "Chennai", ward: "T Nagar Ward", landmark: "Pondy Bazaar bus shelter", time: "13d ago", status: "Open", description: "The bus shelter roof leaks during rain and leaves commuters without a dry place to wait.", upvotes: 86 },
  { ...initialPosts[4], id: 25, city: "New Delhi", ward: "Saket Ward", landmark: "Saket District Centre", time: "14d ago", status: "In review", description: "The public footpath near the district centre is blocked by unmarked parking during the evening rush.", upvotes: 94 },
  { ...initialPosts[5], id: 26, city: "Kochi", ward: "Edappally Ward", landmark: "Edappally toll junction", time: "14d ago", status: "Resolved", description: "Overflowing bins near the junction were cleared and a daily collection route has been added.", upvotes: 82 },
  { ...initialPosts[6], id: 27, city: "Hyderabad", ward: "Kukatpally Ward", landmark: "KPHB Phase 3 park", time: "15d ago", status: "In review", description: "The park hand pump is not working, leaving morning walkers without drinking water.", upvotes: 77 },
  { ...initialPosts[7], id: 28, city: "Ahmedabad", ward: "Satellite Ward", landmark: "Jodhpur crossroad", time: "15d ago", status: "Resolved", description: "The crossing signal timing was adjusted after residents reported long waits for pedestrians.", upvotes: 101 },
  { ...initialPosts[0], id: 29, city: "Pune", ward: "Shivajinagar Ward", landmark: "FC Road pedestrian crossing", time: "16d ago", status: "In review", description: "The pedestrian signal near the college district is too brief for older residents to cross comfortably.", upvotes: 96 },
  { ...initialPosts[0], id: 30, city: "Downtown", ward: "Central Market Ward", landmark: "Station Road crossing", time: "17d ago", status: "Open", description: "A broken manhole cover near the station road is causing traffic congestion and risk for pedestrians.", upvotes: 142 },
  { ...initialPosts[1], id: 31, city: "Old Town", ward: "Heritage Lane Ward", landmark: "Clock tower plaza", time: "18d ago", status: "In review", description: "Streetlights around the clock tower plaza are failing after sunset and residents feel unsafe after dark.", upvotes: 116 },
  { ...initialPosts[2], id: 32, city: "Riverside", ward: "Harbor Road Ward", landmark: "Canal side market", time: "19d ago", status: "Open", description: "Drain water is overflowing onto the sidewalk by the riverside market and needs urgent cleanup.", upvotes: 127 },
  { ...initialPosts[3], id: 33, city: "West End", ward: "Park Avenue Ward", landmark: "Main square bench area", time: "20d ago", status: "Resolved", description: "The public seating area near the square was repaired and replaced after repeated complaints about loose planks.", upvotes: 88 },
  { ...initialPosts[4], id: 34, city: "North View", ward: "Civic Hill Ward", landmark: "North park gate", time: "21d ago", status: "Open", description: "The park gate area is blocked by damaged paving and creates a trip hazard for evening walkers.", upvotes: 79 },
  { ...initialPosts[5], id: 35, city: "East Gate", ward: "Gateway Road Ward", landmark: "Bus terminal approach", time: "22d ago", status: "In review", description: "The road sign near the bus terminal is missing and confusion has increased during morning rush hour.", upvotes: 82 },
];

export const posts: CivicPost[] = [...initialPosts, ...additionalPosts, ...areaExpansionPosts];