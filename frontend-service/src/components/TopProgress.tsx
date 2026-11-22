interface Props {
  active: boolean;
}

function TopProgressBar({ active }: Props) {
  if (!active) return null;
  return (
    <div className="fixed top-0 left-0 right-0 z-[100] h-[3px] overflow-hidden bg-transparent">
      <div className="h-full w-1/3 bg-gradient-to-r from-violet-500 via-cyan-400 to-violet-500 animate-[loadBar_1.1s_ease-in-out_infinite]" />
    </div>
  );
}

export default TopProgressBar;
