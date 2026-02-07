import { useEffect, useMemo, useState } from "react";
import { loadCsv } from "../utils/loadCsv";
import { pickCol } from "../utils/schema";
import { toNum, safeDiv } from "../utils/format";

function normalizeGeneric(raw, labelKeyCandidates) {
  if (!raw?.length) return [];
  const s = raw[0];

  const labelCol = pickCol(s, labelKeyCandidates);
  const clicksCol = pickCol(s, ["clicks"]);
  const imprCol = pickCol(s, ["impressions", "impr"]);
  const costCol = pickCol(s, ["cost"]);
  const ctrCol = pickCol(s, ["ctr"]);
  const cpcCol = pickCol(s, ["avg cpc", "average cpc", "cpc"]);

  return raw.map((r, idx) => {
    const clicks = toNum(r[clicksCol]);
    const impressions = toNum(r[imprCol]);
    const cost = toNum(r[costCol]);

    const ctr = ctrCol ? Number(r[ctrCol]) : safeDiv(clicks, impressions);
    const avg_cpc = cpcCol ? toNum(r[cpcCol]) : safeDiv(cost, clicks);

    return {
      __key: `${idx}-${String(r[labelCol] ?? "")}`,
      label: String(r[labelCol] ?? "").trim(),
      clicks,
      impressions,
      cost,
      ctr: Number.isFinite(ctr) ? ctr : 0,
      avg_cpc: Number.isFinite(avg_cpc) ? avg_cpc : 0,
    };
  }).filter(x => x.label);
}

export function useDeviceNetworkData() {
  const [devicesRaw, setDevicesRaw] = useState([]);
  const [networksRaw, setNetworksRaw] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([
      loadCsv("/data/devices_clean.csv"),
      loadCsv("/data/networks_clean.csv"),
    ])
      .then(([d, n]) => {
        setDevicesRaw(d);
        setNetworksRaw(n);
      })
      .catch((e) => setErr(String(e)));
  }, []);

  const devices = useMemo(
    () => normalizeGeneric(devicesRaw, ["device", "devices"]),
    [devicesRaw]
  );

  const networks = useMemo(
    () => normalizeGeneric(networksRaw, ["network", "networks"]),
    [networksRaw]
  );

  return { devices, networks, err };
}
