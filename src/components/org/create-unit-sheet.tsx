import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { NIGERIAN_STATES } from "@repo/types";
import {
  api,
  ApiError,
  type OrgRegion,
  type OrgState,
} from "@/src/lib/api";
import {
  Chip,
  ChipRow,
  Field,
  GhostButton,
  PrimaryButton,
} from "@/src/components/ui";
import { showAppAlert } from "@/src/components/premium/app-alert";
import { InlineNotice } from "@/src/components/premium/states";
import { BottomSheet } from "@/src/components/premium/bottom-sheet";
import { SheetHeader } from "@/src/components/premium/sheet-header";
import { spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


export type CreateKind = "region" | "state" | "zone" | "district" | "branch" | null;

export function CreateUnitSheet({
  kind,
  regions,
  allStates,
  onClose,
  onCreated,
}: {
  kind: CreateKind;
  regions: OrgRegion[];
  allStates: OrgState[];
  onClose: () => void;
  onCreated: () => Promise<void> | void;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const [regionName, setRegionName] = useState("");
  const [stateName, setStateName] = useState<string>(NIGERIAN_STATES[0] ?? "");
  const [stateRegionId, setStateRegionId] = useState("");
  const [zoneName, setZoneName] = useState("");
  const [zoneStateId, setZoneStateId] = useState("");
  const [districtName, setDistrictName] = useState("");
  const [districtStateId, setDistrictStateId] = useState("");
  const [districtZoneId, setDistrictZoneId] = useState("");
  const [branchName, setBranchName] = useState("");
  const [branchAddress, setBranchAddress] = useState("");
  const [branchZoneId, setBranchZoneId] = useState("");
  const [branchDistrictId, setBranchDistrictId] = useState("");
  const [branchStateId, setBranchStateId] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Prefill parent-state pickers with the first state when the sheet opens.
  useEffect(() => {
    if (kind === null) return;
    const firstId = allStates[0]?.id ?? "";
    setZoneStateId((prev) => prev || firstId);
    setBranchStateId((prev) => prev || firstId);
    setDistrictStateId((prev) => prev || firstId);
  }, [kind, allStates]);

  const zonesForBranch = useMemo(
    () => allStates.find((s) => s.id === branchStateId)?.zones ?? [],
    [allStates, branchStateId],
  );

  const zonesForDistrict = useMemo(
    () => allStates.find((s) => s.id === districtStateId)?.zones ?? [],
    [allStates, districtStateId],
  );

  const districtsForBranch = useMemo(
    () => zonesForBranch.find((z) => z.id === branchZoneId)?.districts ?? [],
    [zonesForBranch, branchZoneId],
  );

  function resetForm() {
    setRegionName("");
    setZoneName("");
    setDistrictName("");
    setBranchName("");
    setBranchAddress("");
    setStateName(NIGERIAN_STATES[0] ?? "");
    setFormError(null);
    onClose();
  }

  function requestClose() {
    if (busy) return;
    const dirty =
      regionName.trim().length > 0 ||
      zoneName.trim().length > 0 ||
      districtName.trim().length > 0 ||
      branchName.trim().length > 0 ||
      branchAddress.trim().length > 0 ||
      stateName !== (NIGERIAN_STATES[0] ?? "");
    if (!dirty) {
      onClose();
      return;
    }
    void (async () => {
      const discard = await showAppAlert(
        "Discard changes?",
        "The organisation details you entered will be lost.",
        { confirmLabel: "Discard", cancelLabel: "Keep editing", destructive: true },
      );
      if (discard) resetForm();
    })();
  }

  async function submitCreate() {
    setFormError(null);
    setBusy(true);
    try {
      if (kind === "region") {
        if (!regionName.trim()) {
          setFormError("Region name is required.");
          return;
        }
        await api.createRegion({ name: regionName.trim() });
      } else if (kind === "state") {
        await api.createState({
          name: stateName,
          regionId: stateRegionId || undefined,
        });
      } else if (kind === "zone") {
        if (!zoneName.trim() || !zoneStateId) {
          setFormError("Zone name and state are required.");
          return;
        }
        await api.createZone({ name: zoneName.trim(), stateId: zoneStateId });
      } else if (kind === "district") {
        if (!districtName.trim() || !districtZoneId) {
          setFormError("District name and zone are required.");
          return;
        }
        await api.createDistrict({
          name: districtName.trim(),
          zoneId: districtZoneId,
        });
      } else if (kind === "branch") {
        if (!branchName.trim() || !branchStateId) {
          setFormError("Branch name and state are required.");
          return;
        }
        await api.createBranch({
          name: branchName.trim(),
          stateId: branchStateId,
          zoneId: branchZoneId || undefined,
          districtId: branchDistrictId || undefined,
          address: branchAddress.trim() || undefined,
        });
      }
      resetForm();
      await onCreated();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  return (
  <BottomSheet
    visible={kind !== null}
    onClose={requestClose}
    scrollable
    footer={
      <>
        {formError ? <InlineNotice message={formError} /> : null}
        <View style={styles.modalActions}>
          <View style={{ flex: 1 }}>
            <GhostButton
              label="Cancel"
              onPress={requestClose}
              disabled={busy}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              label="Create"
              loading={busy}
              onPress={() => void submitCreate()}
            />
          </View>
        </View>
      </>
    }
  >
    <SheetHeader
      title={`Create ${kind ?? ""}`}
      subtitle="Add this unit to the central territory registry."
      onClose={requestClose}
      closeDisabled={busy}
    />

    {kind === "region" ? (
      <Field
        label="Region name"
        value={regionName}
        onChangeText={setRegionName}
        placeholder="e.g. National Region"
      />
    ) : null}

    {kind === "state" ? (
      <>
        <Text style={styles.label}>Region (optional)</Text>
        <ChipRow>
          <Chip
            label="No region"
            active={!stateRegionId}
            onPress={() => setStateRegionId("")}
          />
          {regions.map((r) => (
            <Chip
              key={r.id}
              label={r.name}
              active={stateRegionId === r.id}
              onPress={() => setStateRegionId(r.id)}
            />
          ))}
        </ChipRow>
        <Text style={styles.label}>Nigerian state</Text>
        <View style={styles.statePicker}>
          {NIGERIAN_STATES.map((name) => (
            <Pressable
              key={name}
              style={[styles.option, stateName === name && styles.optionActive]}
              onPress={() => setStateName(name)}
            >
              <Text
                style={[
                  styles.optionText,
                  stateName === name && styles.optionTextActive,
                ]}
              >
                {name}
              </Text>
            </Pressable>
          ))}
        </View>
      </>
    ) : null}

    {kind === "zone" ? (
      <>
        <Text style={styles.label}>Parent state</Text>
        <ChipRow>
          {allStates.map((s) => (
            <Chip
              key={s.id}
              label={s.name}
              active={zoneStateId === s.id}
              onPress={() => setZoneStateId(s.id)}
            />
          ))}
        </ChipRow>
        <Field
          label="Zone name"
          value={zoneName}
          onChangeText={setZoneName}
          placeholder="e.g. Lagos Central"
        />
      </>
    ) : null}

    {kind === "district" ? (
      <>
        <Text style={styles.label}>Parent state</Text>
        <ChipRow>
          {allStates.map((s) => (
            <Chip
              key={s.id}
              label={s.name}
              active={districtStateId === s.id}
              onPress={() => {
                setDistrictStateId(s.id);
                setDistrictZoneId("");
              }}
            />
          ))}
        </ChipRow>
        <Text style={styles.label}>Parent zone</Text>
        <ChipRow>
          {zonesForDistrict.map((z) => (
            <Chip
              key={z.id}
              label={z.name}
              active={districtZoneId === z.id}
              onPress={() => setDistrictZoneId(z.id)}
            />
          ))}
        </ChipRow>
        <Field
          label="District name"
          value={districtName}
          onChangeText={setDistrictName}
          placeholder="e.g. Lagos Island"
        />
      </>
    ) : null}

    {kind === "branch" ? (
      <>
        <Text style={styles.label}>State</Text>
        <ChipRow>
          {allStates.map((s) => (
            <Chip
              key={s.id}
              label={s.name}
              active={branchStateId === s.id}
              onPress={() => {
                setBranchStateId(s.id);
                setBranchZoneId("");
                setBranchDistrictId("");
              }}
            />
          ))}
        </ChipRow>
        <Text style={styles.label}>Zone (optional)</Text>
        <ChipRow>
          <Chip
            label="No zone"
            active={!branchZoneId}
            onPress={() => {
              setBranchZoneId("");
              setBranchDistrictId("");
            }}
          />
          {zonesForBranch.map((z) => (
            <Chip
              key={z.id}
              label={z.name}
              active={branchZoneId === z.id}
              onPress={() => {
                setBranchZoneId(z.id);
                setBranchDistrictId("");
              }}
            />
          ))}
        </ChipRow>
        {branchZoneId && districtsForBranch.length > 0 ? (
          <>
            <Text style={styles.label}>District (optional)</Text>
            <ChipRow>
              <Chip
                label="No district"
                active={!branchDistrictId}
                onPress={() => setBranchDistrictId("")}
              />
              {districtsForBranch.map((d) => (
                <Chip
                  key={d.id}
                  label={d.name}
                  active={branchDistrictId === d.id}
                  onPress={() => setBranchDistrictId(d.id)}
                />
              ))}
            </ChipRow>
          </>
        ) : null}
        <Field
          label="Branch name"
          value={branchName}
          onChangeText={setBranchName}
        />
        <Field
          label="Address (optional)"
          value={branchAddress}
          onChangeText={setBranchAddress}
        />
      </>
    ) : null}

  </BottomSheet>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  label: {
    ...typography.caption,
    color: palette.textMuted,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  statePicker: {
    marginTop: spacing.xs,
  },
  option: {
    paddingVertical: 12,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.borderSubtle,
  },
  optionActive: { backgroundColor: palette.bgSubtle },
  optionText: { ...typography.body, color: palette.textPrimary },
  optionTextActive: { fontWeight: "600", color: palette.textPrimary },
  modalActions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
});
