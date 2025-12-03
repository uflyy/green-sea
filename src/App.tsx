import React, { useState, useEffect, useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Sankey,
  LineChart,
  Line,
} from "recharts";
import {
  Users,
  DollarSign,
  ShoppingBag,
  Utensils,
  Bed,
  Car,
  TrendingUp,
  Activity,
  Play,
  RefreshCw,
  Settings,
  Sliders,
  PieChart as PieIcon,
  BookOpen,
  GraduationCap,
  Info,
  HelpCircle,
  Mail,
  Calculator,
} from "lucide-react";

// --- Types & Interfaces ---

type AgentPersona = "Foodie" | "Shopper" | "Sightseer" | "Networker";
type BudgetTier = "Budget" | "Standard" | "Luxury";

interface Agent {
  id: number;
  tier: BudgetTier;
  persona: AgentPersona;
  totalSpend: number;
  spendingBreakdown: {
    accommodation: number;
    food: number;
    retail: number;
    transport: number;
  };
  dailyLog: {
    day: number;
    activity: string;
    cost: number;
    category: "accommodation" | "food" | "retail" | "transport";
  }[];
}

interface SimulationStats {
  totalEconomicImpact: number;
  avgSpendPerAgent: number;
  sectorTotals: {
    accommodation: number;
    food: number;
    retail: number;
    transport: number;
  };
}

interface SimConfig {
  visitorCount: number;
  eventDuration: number;
  priceLevel: number; // 0.5 to 2.0 multiplier
  composition: {
    budget: number; // Percentage 0-100
    luxury: number; // Percentage 0-100
    // Standard is calculated as remainder
  };
}

// --- Configuration Constants ---

const COLORS = {
  accommodation: "#8884d8", // Purple
  food: "#ff8042", // Orange
  retail: "#00C49F", // Teal
  transport: "#FFBB28", // Yellow
  budget: "#9ca3af",
  standard: "#60a5fa",
  luxury: "#f472b6",
};

const BASE_COSTS = {
  accommodation: { Budget: 80, Standard: 180, Luxury: 450 },
  food: { Budget: 30, Standard: 70, Luxury: 200 },
  transport: { Budget: 10, Standard: 30, Luxury: 80 },
  retail: { Budget: 20, Standard: 50, Luxury: 300 }, // Base potential spend
};

// --- Simulation Logic ---

const generateAgents = (
  count: number,
  composition: { budget: number; luxury: number }
): Agent[] => {
  const agents: Agent[] = [];
  const personas: AgentPersona[] = [
    "Foodie",
    "Shopper",
    "Sightseer",
    "Networker",
  ];

  // Calculate probability cutoffs based on config
  const budgetCutoff = composition.budget / 100;
  const luxuryCutoff = (100 - composition.luxury) / 100;
  // Logic:
  // If rand < budgetCutoff -> Budget
  // Else if rand < luxuryCutoff -> Standard
  // Else -> Luxury

  for (let i = 1; i <= count; i++) {
    const rTier = Math.random();
    let tier: BudgetTier;

    if (rTier < budgetCutoff) {
      tier = "Budget";
    } else if (rTier < luxuryCutoff) {
      tier = "Standard";
    } else {
      tier = "Luxury";
    }

    // Random Persona
    const persona = personas[Math.floor(Math.random() * personas.length)];

    agents.push({
      id: i,
      tier,
      persona,
      totalSpend: 0,
      spendingBreakdown: { accommodation: 0, food: 0, retail: 0, transport: 0 },
      dailyLog: [],
    });
  }
  return agents;
};

const runDaySimulation = (
  agents: Agent[],
  day: number,
  priceMultiplier: number
): Agent[] => {
  return agents.map((agent) => {
    const updatedAgent = { ...agent };
    const multiplier = (Math.random() * 0.4 + 0.8) * priceMultiplier; // Random variance * Global Price Level

    // 1. Accommodation (Fixed daily cost based on tier)
    const hotelCost = BASE_COSTS.accommodation[agent.tier] * priceMultiplier; // Hotel prices scale directly
    updatedAgent.spendingBreakdown.accommodation += hotelCost;
    updatedAgent.dailyLog.push({
      day,
      activity: "Hotel Stay",
      cost: hotelCost,
      category: "accommodation",
    });

    // 2. Transport (Ride shares, taxis, trains)
    // Sightseers move around more
    const moveFactor = agent.persona === "Sightseer" ? 1.5 : 1;
    const transportCost = Math.round(
      BASE_COSTS.transport[agent.tier] * multiplier * moveFactor
    );
    updatedAgent.spendingBreakdown.transport += transportCost;
    updatedAgent.dailyLog.push({
      day,
      activity: "Travel/Transit",
      cost: transportCost,
      category: "transport",
    });

    // 3. Food (Restaurants, Cafes)
    // Foodies spend 2x more on food
    const foodFactor = agent.persona === "Foodie" ? 2.0 : 1;
    const foodCost = Math.round(
      BASE_COSTS.food[agent.tier] * multiplier * foodFactor
    );
    updatedAgent.spendingBreakdown.food += foodCost;
    updatedAgent.dailyLog.push({
      day,
      activity: "Dining",
      cost: foodCost,
      category: "food",
    });

    // 4. Retail (Souvenirs, Shopping)
    // Shoppers spend 2.5x more, Networkers spend less
    const shopFactor =
      agent.persona === "Shopper"
        ? 2.5
        : agent.persona === "Networker"
        ? 0.5
        : 1;
    // Not everyone shops every day
    const willShop = Math.random() > 0.3;
    if (willShop) {
      const retailCost = Math.round(
        BASE_COSTS.retail[agent.tier] * multiplier * shopFactor
      );
      updatedAgent.spendingBreakdown.retail += retailCost;
      updatedAgent.dailyLog.push({
        day,
        activity: "Shopping",
        cost: retailCost,
        category: "retail",
      });
    }

    updatedAgent.totalSpend =
      updatedAgent.spendingBreakdown.accommodation +
      updatedAgent.spendingBreakdown.food +
      updatedAgent.spendingBreakdown.retail +
      updatedAgent.spendingBreakdown.transport;

    return updatedAgent;
  });
};

// --- Components ---

const StatCard = ({ title, value, icon: Icon, color }: any) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
    <div className={`p-3 rounded-full ${color} bg-opacity-10`}>
      <Icon className={`w-6 h-6 ${color.replace("bg-", "text-")}`} />
    </div>
    <div>
      <p className="text-sm text-slate-500 font-medium">{title}</p>
      <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
    </div>
  </div>
);

export default function SimulationDashboard() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [stats, setStats] = useState<SimulationStats | null>(null);
  const [simulatedDays, setSimulatedDays] = useState(0);
  const [activeTab, setActiveTab] = useState("overview");
  const [showConfig, setShowConfig] = useState(false);

  // Simulation Configuration State
  const [config, setConfig] = useState<SimConfig>({
    visitorCount: 100,
    eventDuration: 3,
    priceLevel: 1.0,
    composition: {
      budget: 30,
      luxury: 20,
    },
  });

  // Derived Standard Percentage
  const standardPct =
    100 - config.composition.budget - config.composition.luxury;

  // Initialize Simulation (Reset)
  const initSimulation = () => {
    const newAgents = generateAgents(config.visitorCount, config.composition);
    setAgents(newAgents);
    setSimulatedDays(0);
    calculateStats(newAgents);
  };

  // Re-run init if config fundamental changes (count or composition)
  // We don't auto-run on every slider change to avoid chaos, but user can hit "Apply"
  useEffect(() => {
    initSimulation();
  }, [config.visitorCount]); // Auto-update on count change, others wait for manual reset or play

  const calculateStats = (currentAgents: Agent[]) => {
    const totalImpact = currentAgents.reduce((sum, a) => sum + a.totalSpend, 0);
    const sectors = currentAgents.reduce(
      (acc, agent) => ({
        accommodation:
          acc.accommodation + agent.spendingBreakdown.accommodation,
        food: acc.food + agent.spendingBreakdown.food,
        retail: acc.retail + agent.spendingBreakdown.retail,
        transport: acc.transport + agent.spendingBreakdown.transport,
      }),
      { accommodation: 0, food: 0, retail: 0, transport: 0 }
    );

    setStats({
      totalEconomicImpact: totalImpact,
      avgSpendPerAgent:
        currentAgents.length > 0 ? totalImpact / currentAgents.length : 0,
      sectorTotals: sectors,
    });
  };

  const advanceDay = () => {
    if (simulatedDays >= config.eventDuration) return;
    const nextDay = simulatedDays + 1;
    const updatedAgents = runDaySimulation(agents, nextDay, config.priceLevel);
    setAgents(updatedAgents);
    setSimulatedDays(nextDay);
    calculateStats(updatedAgents);
  };

  const runFullSimulation = () => {
    let currentAgents = generateAgents(config.visitorCount, config.composition);
    for (let i = 1; i <= config.eventDuration; i++) {
      currentAgents = runDaySimulation(currentAgents, i, config.priceLevel);
    }
    setAgents(currentAgents);
    setSimulatedDays(config.eventDuration);
    calculateStats(currentAgents);
  };

  // --- Data Transformation for Charts ---

  const pieData = stats
    ? [
        {
          name: "Hotels",
          value: stats.sectorTotals.accommodation,
          color: COLORS.accommodation,
        },
        {
          name: "Food & Bev",
          value: stats.sectorTotals.food,
          color: COLORS.food,
        },
        {
          name: "Retail",
          value: stats.sectorTotals.retail,
          color: COLORS.retail,
        },
        {
          name: "Transport",
          value: stats.sectorTotals.transport,
          color: COLORS.transport,
        },
      ]
    : [];

  const dailyTrendData = useMemo(() => {
    const daysArray = Array.from(
      { length: config.eventDuration },
      (_, i) => i + 1
    );
    const data = daysArray.map((d) => ({
      day: `Day ${d}`,
      accommodation: 0,
      food: 0,
      retail: 0,
      transport: 0,
    }));

    agents.forEach((agent) => {
      agent.dailyLog.forEach((log) => {
        const dayIndex = log.day - 1;
        if (data[dayIndex]) {
          // @ts-ignore
          data[dayIndex][log.category] += log.cost;
        }
      });
    });
    return data;
  }, [agents, config.eventDuration]);

  // Transform data for Sankey (Budget Tier -> Sector)
  const sankeyData = useMemo(() => {
    const nodes = [
      { name: "Budget Tier" },
      { name: "Standard Tier" },
      { name: "Luxury Tier" }, // 0, 1, 2
      { name: "Hotels" },
      { name: "Food" },
      { name: "Retail" },
      { name: "Transport" }, // 3, 4, 5, 6
    ];

    const links: { source: number; target: number; value: number }[] = [];
    const linkMap: Record<string, number> = {};

    agents.forEach((agent) => {
      const sourceIdx =
        agent.tier === "Budget" ? 0 : agent.tier === "Standard" ? 1 : 2;
      const addLink = (target: number, amount: number) => {
        const key = `${sourceIdx}-${target}`;
        linkMap[key] = (linkMap[key] || 0) + amount;
      };

      addLink(3, agent.spendingBreakdown.accommodation);
      addLink(4, agent.spendingBreakdown.food);
      addLink(5, agent.spendingBreakdown.retail);
      addLink(6, agent.spendingBreakdown.transport);
    });

    Object.entries(linkMap).forEach(([key, value]) => {
      const [source, target] = key.split("-").map(Number);
      links.push({ source, target, value });
    });

    // Handle empty data case for Sankey
    if (links.length === 0) {
      return { nodes, links: [{ source: 0, target: 3, value: 1 }] };
    }

    return { nodes, links };
  }, [agents]);

  return (
    <div className="min-h-screen bg-slate-50 p-6 font-sans text-slate-900">
      {/* Header */}
      <header className="max-w-7xl mx-auto mb-6 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="flex items-center gap-4">
          {/* Temple T Logo */}
          <div className="shrink-0">
            <img
              src="https://news.temple.edu/sites/news.temple.edu/files/files/Temple_T_logo.png"
              alt="Temple University Logo"
              className="h-20 w-auto object-contain"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>

          {/* Center Branding Text */}
          <div className="border-l-2 border-slate-300 pl-4 py-1">
            <h2 className="text-xl font-serif text-slate-900 leading-tight">
              The U.S.-Asia Center for <br /> Tourism and Hospitality Research
            </h2>
            <p className="text-sm text-slate-500 mt-1 font-sans">
              School of Sport, Tourism and Hospitality Management
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-600" />
            Event Impact Simulator
          </h1>
          <div className="flex gap-3 mt-2">
            <button
              onClick={() => setShowConfig(!showConfig)}
              className={`flex items-center gap-2 px-3 py-1.5 border rounded-lg transition-colors text-xs font-medium ${
                showConfig
                  ? "bg-slate-200 border-slate-300"
                  : "bg-white border-slate-300 hover:bg-slate-50"
              }`}
            >
              <Settings className="w-3 h-3" /> Parameters
            </button>
            <button
              onClick={initSimulation}
              className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-xs font-medium"
            >
              <RefreshCw className="w-3 h-3" /> Reset
            </button>
            <button
              onClick={advanceDay}
              disabled={simulatedDays >= config.eventDuration}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-white text-xs font-medium transition-colors ${
                simulatedDays >= config.eventDuration
                  ? "bg-slate-300"
                  : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              <Play className="w-3 h-3" /> Advance Day
            </button>
          </div>
          <p className="text-slate-400 text-[10px] mt-1 text-right">
            Co-developed by Dr. Yang Yang (and Google Gemini)
          </p>
        </div>
      </header>

      {/* Configuration Panel (Collapsible) */}
      {showConfig && (
        <div className="max-w-7xl mx-auto mb-6 bg-white border border-slate-200 rounded-xl p-6 shadow-sm animate-in slide-in-from-top-4 duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Column 1: General Settings */}
            <div className="space-y-6">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Sliders className="w-5 h-5 text-slate-500" />
                <h3 className="font-semibold text-slate-700">
                  General Settings
                </h3>
              </div>

              {/* Visitor Count Slider */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <label className="text-sm font-medium text-slate-700">
                    Visitor Count
                  </label>
                  <span className="text-sm font-bold text-blue-600">
                    {config.visitorCount}
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="500"
                  step="10"
                  value={config.visitorCount}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      visitorCount: Number(e.target.value),
                    })
                  }
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
              </div>

              {/* Duration Slider */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <label className="text-sm font-medium text-slate-700">
                    Event Duration
                  </label>
                  <span className="text-sm font-bold text-blue-600">
                    {config.eventDuration} Days
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="7"
                  step="1"
                  value={config.eventDuration}
                  onChange={(e) => {
                    const newDuration = Number(e.target.value);
                    setConfig({ ...config, eventDuration: newDuration });
                    if (simulatedDays > newDuration)
                      setSimulatedDays(newDuration);
                  }}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
              </div>

              {/* Price Level Slider */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <label className="text-sm font-medium text-slate-700">
                    Price Level (Inflation)
                  </label>
                  <span className="text-sm font-bold text-blue-600">
                    {config.priceLevel.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3.0"
                  step="0.1"
                  value={config.priceLevel}
                  onChange={(e) =>
                    setConfig({ ...config, priceLevel: Number(e.target.value) })
                  }
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
              </div>
            </div>

            {/* Column 2: Agent Composition */}
            <div className="space-y-6">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <PieIcon className="w-5 h-5 text-slate-500" />
                <h3 className="font-semibold text-slate-700">
                  Agent Composition
                </h3>
              </div>

              <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 space-y-4">
                {/* Budget Slider */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <label className="text-sm font-medium text-slate-600 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-gray-400"></div>{" "}
                      Budget Travelers
                    </label>
                    <span className="text-sm font-bold text-gray-600">
                      {config.composition.budget}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={100 - config.composition.luxury}
                    step="5"
                    value={config.composition.budget}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        composition: {
                          ...config.composition,
                          budget: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-gray-500"
                  />
                </div>

                {/* Luxury Slider */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <label className="text-sm font-medium text-slate-600 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-pink-400"></div>{" "}
                      Luxury Travelers
                    </label>
                    <span className="text-sm font-bold text-pink-500">
                      {config.composition.luxury}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={100 - config.composition.budget}
                    step="5"
                    value={config.composition.luxury}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        composition: {
                          ...config.composition,
                          luxury: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full h-2 bg-pink-100 rounded-lg appearance-none cursor-pointer accent-pink-500"
                  />
                </div>

                {/* Standard Display (Read Only) */}
                <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                  <label className="text-sm font-medium text-slate-600 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-400"></div>{" "}
                    Standard Travelers
                  </label>
                  <span className="text-sm font-bold text-blue-500">
                    {standardPct}%
                  </span>
                </div>
                <p className="text-xs text-slate-400 italic text-right">
                  Calculated automatically
                </p>

                {/* Visual Bar */}
                <div className="flex h-3 w-full rounded-full overflow-hidden mt-2">
                  <div
                    style={{ width: `${config.composition.budget}%` }}
                    className="bg-gray-400 h-full"
                  />
                  <div
                    style={{ width: `${standardPct}%` }}
                    className="bg-blue-400 h-full"
                  />
                  <div
                    style={{ width: `${config.composition.luxury}%` }}
                    className="bg-pink-400 h-full"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
            <button
              onClick={initSimulation}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Apply Configuration & Restart
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Economic Impact"
            value={`$${stats?.totalEconomicImpact.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}`}
            icon={TrendingUp}
            color="text-green-600 bg-green-100"
          />
          <StatCard
            title="Avg Spend per Agent"
            value={`$${stats?.avgSpendPerAgent.toFixed(0)}`}
            icon={Users}
            color="text-blue-600 bg-blue-100"
          />
          <StatCard
            title="Accommodation Rev"
            value={`$${stats?.sectorTotals.accommodation.toLocaleString(
              undefined,
              { maximumFractionDigits: 0 }
            )}`}
            icon={Bed}
            color="text-purple-600 bg-purple-100"
          />
          <StatCard
            title="Food & Retail Rev"
            value={`$${(
              (stats?.sectorTotals.food || 0) +
              (stats?.sectorTotals.retail || 0)
            ).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
            icon={ShoppingBag}
            color="text-orange-600 bg-orange-100"
          />
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-slate-200">
          <nav className="-mb-px flex gap-6 overflow-x-auto">
            {[
              { id: "overview", label: "Overview" },
              { id: "spending-flow", label: "Spending Flow" },
              { id: "daily-trends", label: "Daily Trends" },
              { id: "agent-log", label: "Agent Log" },
              { id: "guide", label: "Guide & Education", icon: BookOpen },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors whitespace-nowrap flex items-center gap-2 ${
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
                }`}
              >
                {tab.icon && <tab.icon className="w-4 h-4" />}
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* View Content */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 min-h-[500px]">
          {activeTab === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center h-full">
              <div>
                <h3 className="text-lg font-semibold mb-4">
                  Sector Distribution
                </h3>
                <p className="text-slate-500 mb-6 text-sm">
                  The diagram below breaks down the total economic impact
                  generated by the {agents.length} agents over the{" "}
                  {simulatedDays} day period. Hotels generally capture the fixed
                  revenue, while Food and Retail capture the variable
                  "spillover" spend.
                </p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) =>
                          `$${Number(value).toLocaleString()}`
                        }
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Simulation Insights</h3>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-blue-100 rounded text-blue-600">
                      <Users size={20} />
                    </div>
                    <div>
                      <h4 className="font-medium text-slate-800">
                        Agent Composition
                      </h4>
                      <p className="text-sm text-slate-600 mt-1">
                        Simulating {agents.length} unique visitors.
                        <br />
                        {config.composition.budget}% Budget, {standardPct}%
                        Standard, {config.composition.luxury}% Luxury.
                        <br />
                        Current Price Level:{" "}
                        <span className="font-semibold">
                          {config.priceLevel}x
                        </span>{" "}
                        (Base Costs)
                      </p>
                    </div>
                  </div>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-green-100 rounded text-green-600">
                      <DollarSign size={20} />
                    </div>
                    <div>
                      <h4 className="font-medium text-slate-800">
                        The Spillover Effect
                      </h4>
                      <p className="text-sm text-slate-600 mt-1">
                        While the "Event" might be the draw,{" "}
                        {stats?.totalEconomicImpact
                          ? (
                              ((stats.sectorTotals.food +
                                stats.sectorTotals.retail +
                                stats.sectorTotals.transport) /
                                stats.totalEconomicImpact) *
                              100
                            ).toFixed(1)
                          : 0}
                        % of total spending is flowing into local businesses
                        (Food, Retail, Transport).
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "spending-flow" && (
            <div className="h-[500px] flex flex-col">
              <h3 className="text-lg font-semibold mb-2">
                Spending Flow: Visitor Tier → Sector
              </h3>
              <p className="text-sm text-slate-500 mb-6">
                Tracing how money flows from different budget tiers into
                specific economic sectors.
              </p>
              <ResponsiveContainer width="100%" height="100%">
                <Sankey
                  data={sankeyData}
                  node={{ fill: "#8884d8" }}
                  nodePadding={50}
                  margin={{ left: 20, right: 20, top: 20, bottom: 20 }}
                  link={{ stroke: "#cbd5e1" }}
                >
                  <Tooltip />
                </Sankey>
              </ResponsiveContainer>
            </div>
          )}

          {activeTab === "daily-trends" && (
            <div className="h-[500px]">
              <h3 className="text-lg font-semibold mb-6">
                Daily Economic Injection by Category
              </h3>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyTrendData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="day" />
                  <YAxis tickFormatter={(val) => `$${val}`} />
                  <Tooltip
                    formatter={(value) => [
                      `$${Number(value).toLocaleString()}`,
                      "Spend",
                    ]}
                  />
                  <Legend />
                  <Bar
                    dataKey="accommodation"
                    stackId="a"
                    fill={COLORS.accommodation}
                    name="Hotels"
                  />
                  <Bar
                    dataKey="food"
                    stackId="a"
                    fill={COLORS.food}
                    name="Restaurants"
                  />
                  <Bar
                    dataKey="retail"
                    stackId="a"
                    fill={COLORS.retail}
                    name="Retail"
                  />
                  <Bar
                    dataKey="transport"
                    stackId="a"
                    fill={COLORS.transport}
                    name="Ride Share/Transport"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {activeTab === "agent-log" && (
            <div className="overflow-hidden">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">
                  Individual Agent Decisions
                </h3>
                <span className="text-xs font-mono bg-slate-100 px-2 py-1 rounded text-slate-500">
                  Showing first 10 agents
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Agent ID</th>
                      <th className="px-4 py-3 font-medium">Budget Tier</th>
                      <th className="px-4 py-3 font-medium">Persona</th>
                      <th className="px-4 py-3 font-medium">Total Spend</th>
                      <th className="px-4 py-3 font-medium">Primary Expense</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {agents.slice(0, 10).map((agent) => {
                      const entries = Object.entries(agent.spendingBreakdown);
                      const maxCategory =
                        entries.length > 0
                          ? entries.reduce((a, b) => (a[1] > b[1] ? a : b))[0]
                          : "None";
                      return (
                        <tr key={agent.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono text-slate-600">
                            #{agent.id.toString().padStart(3, "0")}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium 
                               ${
                                 agent.tier === "Luxury"
                                   ? "bg-purple-100 text-purple-700"
                                   : agent.tier === "Standard"
                                   ? "bg-blue-100 text-blue-700"
                                   : "bg-gray-100 text-gray-700"
                               }`}
                            >
                              {agent.tier}
                            </span>
                          </td>
                          <td className="px-4 py-3">{agent.persona}</td>
                          <td className="px-4 py-3 font-medium text-slate-800">
                            ${agent.totalSpend.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 capitalize text-slate-600">
                            {maxCategory}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "guide" && (
            <div className="space-y-12">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                {/* Left Column: User Guide */}
                <div className="space-y-8">
                  <div>
                    <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-4">
                      <HelpCircle className="text-blue-600" /> How to Use This
                      Simulator
                    </h3>
                    <div className="prose text-slate-600 text-sm space-y-4">
                      <p>
                        This tool is designed to model the economic impact of
                        events by simulating individual decision-making agents.
                      </p>

                      <ol className="list-decimal pl-4 space-y-3">
                        <li>
                          <strong>Set Your Parameters:</strong> Click the{" "}
                          <span className="inline-flex items-center px-2 py-0.5 rounded border border-slate-300 bg-slate-100 text-xs">
                            Settings
                          </span>{" "}
                          button in the header. Adjust the number of visitors,
                          event duration, and local price levels.
                        </li>
                        <li>
                          <strong>Define Audience:</strong> Use the "Agent
                          Composition" sliders to determine the wealth of your
                          visitors.
                          <br />
                          <em className="text-xs text-slate-500">
                            Example: A high-end Tech Conference might be 60%
                            Luxury, while a Student Festival might be 80%
                            Budget.
                          </em>
                        </li>
                        <li>
                          <strong>Run the Simulation:</strong>
                          <ul className="list-disc pl-4 mt-1">
                            <li>
                              Use <strong>Advance Day</strong> to watch the
                              economy grow step-by-step.
                            </li>
                            <li>
                              Use <strong>Run Full 3-Day</strong> to see
                              immediate results.
                            </li>
                          </ul>
                        </li>
                        <li>
                          <strong>Analyze Data:</strong> Switch between tabs to
                          see the "Spillover Effect" (Overview), how different
                          demographics spend (Spending Flow), or the daily
                          accumulation of revenue (Daily Trends).
                        </li>
                      </ol>
                    </div>
                  </div>
                </div>

                {/* Right Column: Educator's Corner */}
                <div className="bg-slate-50 p-6 rounded-xl border border-blue-100 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <GraduationCap className="w-32 h-32 text-blue-900" />
                  </div>

                  <h3 className="text-xl font-bold text-blue-900 flex items-center gap-2 mb-4 relative z-10">
                    <GraduationCap className="text-blue-700" /> For Educators
                  </h3>

                  <div className="prose text-slate-700 text-sm space-y-6 relative z-10">
                    <p className="font-medium">
                      This Agent-Based Model (ABM) helps students visualize
                      "Economic Leakage" and "Multiplier Effects" in real-time.
                    </p>

                    <div>
                      <h4 className="font-bold text-blue-800">
                        Classroom Activity: Sensitivity Analysis
                      </h4>
                      <p className="mb-2">
                        Ask students to run two scenarios and compare the Total
                        Economic Impact:
                      </p>
                      <ul className="list-disc pl-4 space-y-1">
                        <li>
                          <strong>Scenario A (The "Minnow"):</strong> 500
                          Visitors, 80% Budget Tier.
                        </li>
                        <li>
                          <strong>Scenario B (The "Whale"):</strong> 100
                          Visitors, 80% Luxury Tier.
                        </li>
                      </ul>
                      <p className="mt-2 text-xs italic">
                        Discussion: Which scenario is better for the local hotel
                        industry? Which is better for local retail? Does volume
                        always beat yield?
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Technical Specifications Section */}
              <div className="border-t border-slate-200 pt-8">
                <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-6">
                  <Calculator className="text-blue-600" /> Technical
                  Specifications & Logic
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Base Costs Table */}
                  <div>
                    <h4 className="font-semibold text-slate-700 mb-3 text-sm">
                      Base Daily Spending (Benchmark)
                    </h4>
                    <p className="text-xs text-slate-500 mb-4">
                      The model uses these base values before applying random
                      variance (0.8x-1.2x) and inflation multipliers.
                    </p>
                    <div className="overflow-hidden border border-slate-200 rounded-lg">
                      <table className="min-w-full text-xs text-left">
                        <thead className="bg-slate-50 font-semibold text-slate-600">
                          <tr>
                            <th className="px-3 py-2 border-r border-slate-200">
                              Category
                            </th>
                            <th className="px-3 py-2 text-center border-r border-slate-200">
                              Budget
                            </th>
                            <th className="px-3 py-2 text-center border-r border-slate-200">
                              Standard
                            </th>
                            <th className="px-3 py-2 text-center text-pink-600">
                              Luxury
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {Object.entries(BASE_COSTS).map(
                            ([category, costs]) => (
                              <tr key={category}>
                                <td className="px-3 py-2 font-medium capitalize text-slate-700">
                                  {category}
                                </td>
                                <td className="px-3 py-2 text-center text-slate-600">
                                  ${costs.Budget}
                                </td>
                                <td className="px-3 py-2 text-center text-slate-600">
                                  ${costs.Standard}
                                </td>
                                <td className="px-3 py-2 text-center text-pink-600 font-medium">
                                  ${costs.Luxury}
                                </td>
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Multiplier Logic */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-slate-700 mb-2 text-sm">
                      Behavioral Logic
                    </h4>
                    <ul className="space-y-3 text-sm text-slate-600">
                      <li className="flex gap-2">
                        <div className="min-w-6 font-mono text-blue-600 font-bold">
                          1.
                        </div>
                        <div>
                          <strong>Random Variance:</strong> Every agent has a
                          daily random spending fluctuation between{" "}
                          <span className="font-mono bg-slate-100 px-1 rounded">
                            0.8x
                          </span>{" "}
                          and{" "}
                          <span className="font-mono bg-slate-100 px-1 rounded">
                            1.2x
                          </span>
                          .
                        </div>
                      </li>
                      <li className="flex gap-2">
                        <div className="min-w-6 font-mono text-blue-600 font-bold">
                          2.
                        </div>
                        <div>
                          <strong>Persona Multipliers:</strong> Agents are
                          assigned random personas that drastically alter
                          spending in specific categories:
                          <ul className="list-disc pl-4 mt-1 space-y-1 text-xs text-slate-500">
                            <li>
                              <strong>Foodies:</strong> 2.0x multiplier on
                              Dining costs.
                            </li>
                            <li>
                              <strong>Shoppers:</strong> 2.5x multiplier on
                              Retail costs.
                            </li>
                            <li>
                              <strong>Sightseers:</strong> 1.5x multiplier on
                              Transport.
                            </li>
                          </ul>
                        </div>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Contact Footer */}
                <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-center gap-2 text-sm text-slate-500">
                  <Mail className="w-4 h-4" />
                  <span>
                    If you have any questions, please contact{" "}
                    <a
                      href="mailto:yangy@temple.edu"
                      className="text-blue-600 hover:underline"
                    >
                      yangy@temple.edu
                    </a>
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
