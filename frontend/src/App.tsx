import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#f59e0b";

const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "ticketPrice", type: "uint256" }, { name: "maxTickets", type: "uint256" }, { name: "endAt", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "enter", type: "function", stateMutability: "payable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "draw", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getRaffle", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "creator", type: "address" }, { name: "title", type: "string" }, { name: "ticketPrice", type: "uint256" }, { name: "maxTickets", type: "uint256" }, { name: "endAt", type: "uint256" }, { name: "participantCount", type: "uint256" }, { name: "winner", type: "address" }, { name: "drawn", type: "bool" }] },
  { name: "getMyRaffles", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalRaffles", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

function RaffleCard({ id }: { id: bigint }) {
  const { address } = useAccount();
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRaffle", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const [creator, title, ticketPrice, maxTickets, endAt, participantCount, winner, drawn] = data as [string, string, bigint, bigint, bigint, bigint, string, boolean];
  const now = Date.now() / 1000;
  const ended = now >= Number(endAt);
  const isCreator = creator.toLowerCase() === address?.toLowerCase();
  const full = participantCount >= maxTickets;
  const canDraw = isCreator && !drawn && (ended || full) && participantCount > 0n;
  const prize = ticketPrice * participantCount;

  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontWeight: 700 }}>🎰 {title}</span>
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: drawn ? "#1e2533" : ended || full ? ACCENT + "22" : "#15803d22", color: drawn ? "#64748b" : ended || full ? ACCENT : "#4ade80" }}>
          {drawn ? "Complete" : ended || full ? "Ready to Draw" : "Live"}
        </span>
      </div>
      <div style={{ display: "flex", gap: 16, marginBottom: 10 }}>
        <div><div style={{ fontSize: 12, color: "#64748b" }}>Ticket</div><div style={{ fontWeight: 700, color: ACCENT }}>{formatEther(ticketPrice)} ETH</div></div>
        <div><div style={{ fontSize: 12, color: "#64748b" }}>Entries</div><div style={{ fontWeight: 700 }}>{participantCount.toString()}/{maxTickets.toString()}</div></div>
        <div><div style={{ fontSize: 12, color: "#64748b" }}>Prize Pool</div><div style={{ fontWeight: 700, color: "#4ade80" }}>{formatEther(prize)} ETH</div></div>
      </div>
      {drawn && winner !== "0x0000000000000000000000000000000000000000" && (
        <div style={{ fontSize: 12, color: ACCENT, marginBottom: 8 }}>🏆 Winner: {winner.slice(0, 16)}...</div>
      )}
      {!drawn && !ended && !full && (
        <button style={{ ...s.btn, fontSize: 12, padding: "8px 14px", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "enter", args: [id], value: ticketPrice })} disabled={isPending || isLoading}>
          {isPending || isLoading ? "Entering..." : `Enter (${formatEther(ticketPrice)} ETH)`}
        </button>
      )}
      {canDraw && (
        <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "draw", args: [id] })} disabled={isPending || isLoading}>
          {isPending || isLoading ? "Drawing..." : "Draw Winner 🎲"}
        </button>
      )}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"browse" | "mine" | "create">("browse");
  const [form, setForm] = useState({ title: "", ticketPrice: "0.001", maxTickets: "10", endDate: "" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myRaffles } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyRaffles" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalRaffles" });

  const allIds = total ? Array.from({ length: Number(total) }, (_, i) => BigInt(i)) : [];

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🎰 ArcRaffle</div><div style={{ fontSize: 13, color: "#64748b" }}>On-chain raffles & prizes • {total?.toString() ?? 0} raffles</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to join or create raffles</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "browse")} onClick={() => setTab("browse")}>Browse</button>
            <button style={s.tab(tab === "mine")} onClick={() => setTab("mine")}>My Raffles</button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Create</button>
          </div>
          {tab === "browse" && <div>{allIds.length ? [...allIds].reverse().map(id => <RaffleCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No raffles yet — be the first!</div>}</div>}
          {tab === "mine" && <div>{(myRaffles as bigint[])?.length ? (myRaffles as bigint[]).map(id => <RaffleCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No raffles created yet</div>}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Create a Raffle</div>
              <label style={s.label}>Title</label>
              <input style={s.input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Weekly ETH Raffle, Prize Draw..." />
              <label style={s.label}>Ticket Price (ETH)</label>
              <input type="number" style={s.input} value={form.ticketPrice} onChange={e => setForm({ ...form, ticketPrice: e.target.value })} step="0.001" />
              <label style={s.label}>Max Tickets</label>
              <input type="number" style={s.input} value={form.maxTickets} onChange={e => setForm({ ...form, maxTickets: e.target.value })} min="2" />
              <label style={s.label}>End Date</label>
              <input type="datetime-local" style={s.input} value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [form.title, parseEther(form.ticketPrice || "0"), BigInt(form.maxTickets), BigInt(Math.floor(new Date(form.endDate).getTime() / 1000))] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Creating..." : "Create Raffle 🎰"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
