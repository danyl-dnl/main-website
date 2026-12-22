"use client";

import {
  COMPETITION_DETAILS_DUMMY,
  type CompetitionItem,
} from "../../data/competitions";
import GlassFolderModal, {
  type FolderFileSpec,
} from "../shared/glass-folder-modal";

export default function CompetitionModal({
  item,
  onClose,
}: {
  item: CompetitionItem;
  onClose: () => void;
}) {
  const details = COMPETITION_DETAILS_DUMMY;

  const files: FolderFileSpec[] = [
    {
      id: "ABOUT",
      keyNum: "1",
      label: "About",
      subtitle: "Overview, venue & prize pool",
      content: (
        <div className="space-y-6">
          <p className="max-w-3xl text-sm leading-7 text-white/80 sm:text-base">
            {details.about}
          </p>

          <div
            className="grid grid-cols-1 gap-x-8 gap-y-4 rounded-2xl border p-5 text-sm sm:grid-cols-2 sm:p-6"
            style={{
              background: "rgba(18, 9, 32, 0.72)",
              borderColor: "rgba(255, 222, 238, 0.14)",
            }}
          >
            <div className="flex gap-2">
              <span className="text-[#e7a8cf]/70">DATE:</span>
              <span className="text-white">{item.date}, 2027</span>
            </div>
            <div className="flex gap-2">
              <span className="text-[#e7a8cf]/70">TIME:</span>
              <span className="text-white">{details.time}</span>
            </div>
            <div className="flex gap-2">
              <span className="text-[#e7a8cf]/70">VENUE:</span>
              <span className="text-white">{details.venue}</span>
            </div>
            <div className="flex gap-2">
              <span className="text-[#e7a8cf]/70">FEE:</span>
              <span className="text-white">{details.fee}</span>
            </div>
            <div className="flex gap-2">
              <span className="text-[#e7a8cf]/70">PRIZE POOL:</span>
              <span className="text-white">{item.prize}</span>
            </div>
            <div className="flex gap-2">
              <span className="text-[#e7a8cf]/70">TEAM SIZE:</span>
              <span className="text-white">{details.teamSize}</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "FORMAT",
      keyNum: "2",
      label: "Format",
      subtitle: "Rounds & progression",
      content: (
        <div className="grid gap-3.5">
          {details.format.map(({ phase, title, detail }) => (
            <div
              key={phase}
              className="rounded-2xl border p-4 sm:p-5"
              style={{
                background: "rgba(18, 9, 32, 0.72)",
                borderColor: "rgba(242, 77, 204, 0.2)",
              }}
            >
              <p className="text-[11px] tracking-[0.22em] text-[#f24dcc]">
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
      subtitle: "Guidelines & eligibility",
      content: (
        <ul className="space-y-3 text-sm leading-6 text-white/80 sm:text-base">
          {details.rules.map((rule, idx) => (
            <li
              key={rule}
              className="flex items-start gap-3 rounded-xl border px-4 py-3"
              style={{
                background: "rgba(18, 9, 32, 0.64)",
                borderColor: "rgba(255, 222, 238, 0.12)",
              }}
            >
              <span className="mt-0.5 text-xs font-semibold text-[#f24dcc]">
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
                background: "rgba(18, 9, 32, 0.72)",
                borderColor: "rgba(242, 77, 204, 0.24)",
              }}
            >
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#f2b3dc]/85">
                {role}
              </p>
              <h3 className="mt-1.5 text-lg font-medium text-white">{name}</h3>
              <p className="mt-2 text-sm text-[#ff9cd8]">{phone}</p>
            </div>
          ))}
        </div>
      ),
    },
  ];

  return (
    <GlassFolderModal
      variant="pink"
      titleId="competition-modal-title"
      folderLabel="Competitions"
      title={item.title}
      category={item.category}
      fee={details.fee}
      files={files}
      onClose={onClose}
    />
  );
}
