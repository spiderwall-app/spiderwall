export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="spiderwall-brand">
      <img src="/spiderwall.png" alt="" width="36" height="36" />
      {!compact && <span>Spiderwall</span>}
    </span>
  );
}
