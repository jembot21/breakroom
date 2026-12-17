// Server-side mission allowlist. Commands are fixed here; user input only
// reaches the sandbox as validated stdin (python) or a single argv element
// (url), never as shell text.
export type MissionId = "system" | "python" | "url" | "benchmark";
export type RunParams = { code?: string; url?: string };
export type ExecSpec = { cmd?: string; argv?: string[]; stdin?: string };

export const MISSION_IDS: MissionId[] = ["system", "python", "url", "benchmark"];

const BANNED_PYTHON =
  /import\s+(os|sys|subprocess|socket|shutil|pathlib)|open\s*\(|__import__|\beval\s*\(|\bexec\s*\(/i;

export function validateParams(
  missionId: string,
  params?: RunParams,
): { missionId: MissionId; params: RunParams } {
  if (!MISSION_IDS.includes(missionId as MissionId)) {
    throw new Error("Mission is not allowlisted");
  }
  const id = missionId as MissionId;
  if (id === "python") {
    const code = params?.code ?? "";
    if (!code.trim()) throw new Error("Add a small Python snippet first.");
    if (code.length > 2000)
      throw new Error("Keep your snippet under 2,000 characters.");
    if (BANNED_PYTHON.test(code))
      throw new Error("That snippet uses a restricted operation.");
    return { missionId: id, params: { code } };
  }
  if (id === "url") {
    const value = params?.url ?? "";
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new Error("Enter a valid public URL.");
    }
    if (!["http:", "https:"].includes(url.protocol))
      throw new Error("Use an http or https URL.");
    if (/[\s'"<>]/.test(value))
      throw new Error("Use a URL without spaces or quotes.");
    const host = url.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host === "127.0.0.1" ||
      host === "::1" ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^0\./.test(host)
    )
      throw new Error("Private and local hosts are blocked.");
    if (url.port && !["80", "443"].includes(url.port))
      throw new Error("Only ports 80 and 443 are allowed.");
    return { missionId: id, params: { url: value } };
  }
  return { missionId: id, params: {} };
}

export function buildExec(missionId: MissionId, params: RunParams): ExecSpec {
  switch (missionId) {
    case "system":
      return {
        cmd: "echo 'breakroom@builder-1'; echo '--------------------'; uname -srm; echo \"cpu cores: $(nproc)\"; free -h | head -2; uptime",
      };
    case "python":
      return { argv: ["python3", "-"], stdin: params.code ?? "" };
    case "url":
      return {
        argv: ["curl", "-sI", "--max-time", "8", "--", params.url ?? ""],
      };
    case "benchmark":
      return {
        argv: [
          "python3",
          "-c",
          "import hashlib,time; t=time.time(); [hashlib.sha256(str(i).encode()).hexdigest() for i in range(100000)]; dt=time.time()-t; print('benchmark: sha256 loop'); print('iterations   100,000'); print(f'wall time    {dt*1000:.2f} ms'); print(f'throughput   {100000/dt/1e6:.2f} M ops/s')",
        ],
      };
  }
}

export function mockOutput(missionId: MissionId, params: RunParams) {
  if (missionId === "system")
    return "breakroom@builder-1 (mock)\n--------------------\nOS        Linux x86_64\nCPU       4 vCPU\nMEMORY    8 GiB";
  if (missionId === "python")
    return "Python 3.13 (mock executor)\n--------------------\nscript completed\nexit: 0";
  if (missionId === "url")
    return `HTTP/2 200 (mock executor)\ncontent-type: text/html\nurl: ${params.url ?? ""}`;
  return "benchmark: sha256 loop (mock executor)\niterations   100,000\nwall time    42.18 ms";
}
