export type ScheduleDay = "Day 1" | "Day 2" | "Day 3";

export type ScheduleRealm =
  | "CS TECH"
  | "GEN TECH"
  | "NON TECH"
  | "WORKSHOP"
  | "TALK";

export interface ScheduleItem {
  id: string;
  day: ScheduleDay;
  realm: ScheduleRealm;
  type: "COMPETITION" | "EVENT" | "WORKSHOP" | "TALK";
  title: string;
  startTime: string;
  endTime: string;
  venue: string;
}

export const SCHEDULE_DATA: ScheduleItem[] = [
  {
    id: "reverse-coding",
    day: "Day 1",
    realm: "CS TECH",
    type: "COMPETITION",
    title: "REVERSE CODING",
    startTime: "09:30",
    endTime: "– 10:30 (prelims)",
    venue: "CL - 1",
  },
  {
    id: "codeum-reparo",
    day: "Day 1",
    realm: "CS TECH",
    type: "COMPETITION",
    title: "CODEUM REPARO",
    startTime: "01:00",
    endTime: "– 04:30",
    venue: "CL - 1",
  },
  {
    id: "binary-baton",
    day: "Day 1",
    realm: "CS TECH",
    type: "COMPETITION",
    title: "BINARY BATON",
    startTime: "11:00",
    endTime: "– 12:30",
    venue: "CL - 2",
  },
  {
    id: "ai-nexus-session",
    day: "Day 1",
    realm: "WORKSHOP",
    type: "WORKSHOP",
    title: "AI NEXUS LAB",
    startTime: "02:00",
    endTime: "– 05:00",
    venue: "SDPK Hall",
  },
  {
    id: "abracadabra-day2",
    day: "Day 2",
    realm: "GEN TECH",
    type: "COMPETITION",
    title: "ABRACADABRA",
    startTime: "09:30",
    endTime: "– 12:30",
    venue: "CAD Lab",
  },
  {
    id: "catapult-challenge-day2",
    day: "Day 2",
    realm: "GEN TECH",
    type: "COMPETITION",
    title: "CATAPULT CHALLENGE",
    startTime: "11:00",
    endTime: "– 02:00",
    venue: "Main Lawn",
  },
  {
    id: "decode-the-die-day2",
    day: "Day 2",
    realm: "CS TECH",
    type: "COMPETITION",
    title: "DECODE THE DIE",
    startTime: "01:30",
    endTime: "– 04:00",
    venue: "LH - 204",
  },
  {
    id: "founder-talk-day2",
    day: "Day 2",
    realm: "TALK",
    type: "TALK",
    title: "FOUNDER TALK",
    startTime: "04:15",
    endTime: "– 05:30",
    venue: "Main Audi",
  },
  {
    id: "pixel-play-day3",
    day: "Day 3",
    realm: "NON TECH",
    type: "COMPETITION",
    title: "PIXEL PLAY",
    startTime: "10:00",
    endTime: "– 01:00",
    venue: "Arena - B",
  },
  {
    id: "holo-expo-day3",
    day: "Day 3",
    realm: "GEN TECH",
    type: "EVENT",
    title: "HOLO EXPO",
    startTime: "01:30",
    endTime: "– 04:30",
    venue: "Gallery",
  },
  {
    id: "starlight-live-day3",
    day: "Day 3",
    realm: "NON TECH",
    type: "EVENT",
    title: "STARLIGHT LIVE",
    startTime: "06:30",
    endTime: "– 09:30",
    venue: "Open Stage",
  },
];
