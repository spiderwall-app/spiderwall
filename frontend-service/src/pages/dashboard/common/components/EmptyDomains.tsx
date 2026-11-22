import PrimaryButton from "@/components/PrimaryButton";
import { Globe2, Plus } from "lucide-react";

export default function EmptyDomains({ onAdd }: { onAdd: () => void }) {
  return (
    <div
      className="
        relative
        overflow-hidden
        rounded-2xl
        border
        border-(--line)
        bg-(--surface)
        p-8
        text-center
        backdrop-blur-xl
        dark:border-white/10
      "
    >
      {/* Background glow */}

      <div
        className="
          absolute
          left-1/2
          top-0
          h-32
          w-32
          -translate-x-1/2
          -translate-y-1/2
          rounded-full
          bg-sky-500/20
          blur-3xl
        "
      />

      {/* Icon */}

      <div
        className="
          relative
          mx-auto
          flex
          h-14
          w-14
          items-center
          justify-center
          rounded-2xl
          bg-sky-500/10
          text-sky-400
        "
      >
        <Globe2 size={26} />
      </div>

      {/* Content */}

      <h3
        className="
          relative
          mt-5
          font-semibold
          text-slate-900
          dark:text-slate-100
        "
      >
        No protected domains
      </h3>

      <p
        className="
          relative
          mx-auto
          mt-2
          max-w-sm
          text-sm
          leading-6
          text-slate-400
          dark:text-slate-400
        "
      >
        Add your first domain to start protecting your website with Spiderwall.
      </p>

      {/* Action */}

      <PrimaryButton
        className="
          relative
          mt-5!
          w-fit!
          px-4!
        "
        onClick={onAdd}
        type="button"
      >
        <Plus className="mr-2 h-4 w-4" />
        Add Domain
      </PrimaryButton>
    </div>
  );
}
