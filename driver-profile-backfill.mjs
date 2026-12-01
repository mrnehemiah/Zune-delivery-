export function buildDriverProfileBackfill(profile = {}, metadata = {}) {
  const patch = {};
  const fields = [
    ["full_name", "full_name"],
    ["phone_number", "phone_number"],
    ["date_of_birth", "date_of_birth"],
    ["gender", "gender"]
  ];

  for (const [column, source] of fields) {
    const existing = profile?.[column];
    if (existing != null && String(existing).trim() !== "") continue;

    const candidate = metadata?.[source];
    if (candidate == null) continue;
    const value = String(candidate).trim();
    if (value) patch[column] = value;
  }

  const currentAddress = profile?.residential_address;
  if (currentAddress == null || String(currentAddress).trim() === "") {
    const address = [
      metadata?.residential_area,
      metadata?.district,
      metadata?.region
    ].filter(value => value != null && String(value).trim() !== "")
      .map(value => String(value).trim())
      .join(", ");
    if (address) patch.residential_address = address;
  }

  return patch;
}
