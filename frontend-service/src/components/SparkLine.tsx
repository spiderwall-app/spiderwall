import { Line, LineChart, ResponsiveContainer } from "recharts";

function Sparkline({ data, color = "#a78bfa" }) {
  return (
    <div className="w-20 h-9">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data.map((v) => ({ v }))}>
          <Line
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default Sparkline;
