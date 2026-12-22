"use client";

import { EVENT_DETAILS_DUMMY, type EventItem } from "@/data/events";
import GlassFolderModal, {
  type FolderFileSpec,
} from "../shared/glass-folder-modal";

export default function EventModal({
  item,
  onClose,
}: {
  item: EventItem;
  onClose: () => void;
}) {
  const details = EVENT_DETAILS_DUMMY;

  const files: FolderFileSpec[] = [
    {
      id: "ABOUT",
      keyNum: "1",
      label: "About",
      subtitle: "Overview, venue & capacity",
      content: (
        <div className="space-y-6">
          <p className="max-w-3xl text-sm leading-7 text-white/80 sm:text-base">
            {details.about}
          </p>

          <div
            className="grid grid-cols-1 gap-x-8 gap-y-4 rounded-2xl border p-5 text-sm sm:grid-cols-2 sm:p-6"
            style={{
              background: "rgba(14, 12, 36, 0.72)",
              borderColor: "rgba(199, 210, 254, 0.14)",
            }}
          >
            <div className="flex gap-2">
              <span className="text-indigo-200/70">DATE:</span>
              <span className="text-white">{item.date}, 2027</span>
            </div>
            <div className="flex gap-2">
              <span className="text-indigo-200/70">TIME:</span>
              <span className="text-white">{details.time}</span>
            </div>
            <div className="flex gap-2">
              <span className="text-indigo-200/70">VENUE:</span>
              <span className="text-white">{item.venue}</span>
            </div>
            <div className="flex gap-2">
              <span className="text-indigo-200/70">FEE:</span>
              <span className="text-white">{details.fee}</span>
            </div>
            <div className="flex gap-2">
              <span className="text-indigo-200/70">CAPACITY:</span>
              <span className="text-white">{details.capacity}</span>
            </div>
            <div className="flex gap-2">
              <span className="text-indigo-200/70">STATUS:</span>
              <span className="text-white">{details.status}</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "FORMAT",
      keyNum: "2",
      label: "Format",
      subtitle: "Schedule & session flow",
      content: (
        <div className="grid gap-3.5">
          {details.format.map(({ phase, title, detail }) => (
            <div
              key={phase}
              className="rounded-2xl border p-4 sm:p-5"
              style={{
                background: "rgba(14, 12, 36, 0.72)",
                borderColor: "rgba(129, 140, 248, 0.22)",
              }}
            >
              <p className="text-[11px] tracking-[0.22em] text-indigo-300">
                {phase}
              </p>
              <h3 className="mt-1 text-lg font-medium text-white">{title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-white/75">{detail}</p>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: "RULES",
      keyNum: "3",
      label: "Rules",
      subtitle: "Guidelines & attendance",
      content: (
        <ul className="space-y-3 text-sm leading-6 text-white/80 sm:text-base">
          {details.rules.map((rule, idx) => (
            <li
              key={rule}
              className="flex items-start gap-3 rounded-xl border px-4 py-3"
              style={{
                background: "rgba(14, 12, 36, 0.64)",
                borderColor: "rgba(199, 210, 254, 0.12)",
              }}
            >
              <span className="mt-0.5 text-xs font-semibold text-indigo-300">
                0{idx + 1}
              </span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      id: "CONTACT",
      keyNum: "4",
      label: "Contact",
      subtitle: "Event coordinators",
      content: (
        <div className="grid gap-4 sm:grid-cols-2">
          {details.contacts.map(({ name, role, phone }) => (
            <div
              key={name}
              className="rounded-2xl border p-5"
              style={{
                background: "rgba(14, 12, 36, 0.72)",
                borderColor: "rgba(167, 139, 250, 0.28)",
              }}
            >
              <p className="text-[11px] uppercase tracking-[0.2em] text-indigo-300/80">
                {role}
              </p>
              <h3 className="mt-1.5 text-lg font-medium text-white">{name}</h3>
              <p className="mt-2 text-sm text-purple-200">{phone}</p>
            </div>
          ))}
        </div>
      ),
    },
  ];

  return (
    <GlassFolderModal
      variant="blue"
      titleId="event-modal-title"
      folderLabel="Events"
      title={item.title}
      category={item.category}
      fee={details.fee}
      files={files}
      onClose={onClose}
    />
  );
}
