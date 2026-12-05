import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ONBOARDABLE_ROLES, Role } from "@repo/types";
import {
  type OrgRegion,
  type OrgState,
} from "@/src/lib/api";
import { Chip, ChipRow } from "@/src/components/ui";
import { spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


function formatRole(role: string) {
  return role
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export type OrgForm = {
  role: Role | null;
  regionId: string;
  stateId: string;
  zoneId: string;
  districtId: string;
  branchId: string;
};


type BranchOption = OrgState["zones"][number]["branches"][number] & {
  scopeName: string | null;
};


export function OrgCascadeFields({
  orgTree,
  regions,
  value,
  onChange,
}: {
  orgTree: OrgState[];
  regions: OrgRegion[];
  value: OrgForm;
  onChange: (next: OrgForm) => void;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const zones = useMemo(() => {
    const state = orgTree.find((s) => s.id === value.stateId);
    return state?.zones ?? [];
  }, [orgTree, value.stateId]);

  const stateRecord = useMemo(
    () => orgTree.find((s) => s.id === value.stateId),
    [orgTree, value.stateId],
  );

  const allDistricts = useMemo(
    () =>
      orgTree.flatMap((state) =>
        state.zones.flatMap((zone) =>
          zone.districts.map((district) => ({
            ...district,
            zoneName: zone.name,
          })),
        ),
      ),
    [orgTree],
  );

  const branches = useMemo((): BranchOption[] => {
    const zoneBranches = (zone: OrgState["zones"][number]): BranchOption[] => [
      ...zone.branches.map((branch) => ({
        ...branch,
        scopeName: zone.name as string | null,
      })),
      ...zone.districts.flatMap((district) =>
        district.branches.map((branch) => ({
          ...branch,
          scopeName: `${zone.name} · ${district.name}` as string | null,
        })),
      ),
    ];
    if (value.role === Role.MEMBER) {
      return orgTree.flatMap((state) => [
        ...state.zones.flatMap(zoneBranches),
        ...(state.branches ?? []).map((branch) => ({
          ...branch,
          scopeName: state.name as string | null,
        })),
      ]);
    }
    if (value.role === Role.DISTRICT_PASTOR) {
      const district = allDistricts.find((d) => d.id === value.districtId);
      return (district?.branches ?? []).map((branch) => ({
        ...branch,
        scopeName: district?.name ?? null,
      }));
    }
    if (value.role === Role.STATE_PASTOR) {
      const zoned = zones.flatMap(zoneBranches);
      const unzoned = (stateRecord?.branches ?? []).map((branch) => ({
        ...branch,
        scopeName: null as string | null,
      }));
      return [...zoned, ...unzoned];
    }
    const zone = zones.find((z) => z.id === value.zoneId);
    return zone ? zoneBranches(zone) : [];
  }, [orgTree, allDistricts, stateRecord?.branches, value.role, value.districtId, value.zoneId, zones]);

  const needsRegion = value.role === Role.REGIONAL_PASTOR;
  const needsState =
    value.role === Role.STATE_PASTOR ||
    value.role === Role.ZONAL_PASTOR ||
    value.role === Role.BRANCH_PASTOR;
  const needsZone =
    value.role === Role.ZONAL_PASTOR || value.role === Role.BRANCH_PASTOR;
  const needsDistrict = value.role === Role.DISTRICT_PASTOR;
  const needsBranch = value.role === Role.BRANCH_PASTOR;
  const optionalBranch =
    value.role === Role.STATE_PASTOR ||
    value.role === Role.ZONAL_PASTOR ||
    value.role === Role.DISTRICT_PASTOR ||
    value.role === Role.MEMBER;

  return (
    <View style={{ gap: spacing.md }}>
      <Text style={styles.fieldCaption}>Authority role</Text>
      <Text style={styles.fieldHint}>
        Choose Member / worker when the person has no pastoral authority.
      </Text>
      <ChipRow wrap>
        {ONBOARDABLE_ROLES.map((role) => (
          <Chip
            key={role}
            label={role === Role.MEMBER ? "Member / worker" : formatRole(role)}
            active={value.role === role}
            onPress={() =>
              onChange({
                role,
                regionId: "",
                stateId: "",
                zoneId: "",
                districtId: "",
                branchId: "",
              })
            }
          />
        ))}
      </ChipRow>

      {needsRegion ? (
        <>
          <Text style={styles.fieldCaption}>Region</Text>
          <ChipRow>
            {regions.map((region) => (
              <Chip
                key={region.id}
                label={region.name}
                active={value.regionId === region.id}
                onPress={() =>
                  onChange({
                    ...value,
                    regionId: region.id,
                    stateId: "",
                    zoneId: "",
                    districtId: "",
                    branchId: "",
                  })
                }
              />
            ))}
          </ChipRow>
        </>
      ) : null}

      {needsState ? (
        <>
          <Text style={styles.fieldCaption}>State</Text>
          <ChipRow>
            {orgTree.map((state) => (
              <Chip
                key={state.id}
                label={state.name}
                active={value.stateId === state.id}
                onPress={() =>
                  onChange({
                    ...value,
                    stateId: state.id,
                    zoneId: "",
                    districtId: "",
                    branchId: "",
                  })
                }
              />
            ))}
          </ChipRow>
        </>
      ) : null}

      {needsZone ? (
        <>
          <Text style={styles.fieldCaption}>Zone</Text>
          <ChipRow>
            {zones.map((zone) => (
              <Chip
                key={zone.id}
                label={zone.name}
                active={value.zoneId === zone.id}
                onPress={() =>
                  onChange({
                    ...value,
                    zoneId: zone.id,
                    districtId: "",
                    branchId: "",
                  })
                }
              />
            ))}
          </ChipRow>
        </>
      ) : null}

      {needsDistrict ? (
        <>
          <Text style={styles.fieldCaption}>District</Text>
          <ChipRow>
            {allDistricts.map((district) => (
              <Chip
                key={district.id}
                label={`${district.name} · ${district.zoneName}`}
                active={value.districtId === district.id}
                onPress={() =>
                  onChange({
                    ...value,
                    districtId: district.id,
                    branchId: "",
                  })
                }
              />
            ))}
          </ChipRow>
        </>
      ) : null}

      {needsBranch ? (
        <>
          <Text style={styles.fieldCaption}>Branch</Text>
          <ChipRow>
            {branches.map((branch) => (
              <Chip
                key={branch.id}
                label={
                  branch.scopeName
                    ? `${branch.name} · ${branch.scopeName}`
                    : branch.name
                }
                active={value.branchId === branch.id}
                onPress={() =>
                  onChange({
                    ...value,
                    branchId: branch.id,
                  })
                }
              />
            ))}
          </ChipRow>
        </>
      ) : null}

      {optionalBranch ? (
        <>
          <Text style={styles.fieldCaption}>
            {value.role === Role.MEMBER
              ? "Home branch (optional)"
              : "Home branch (optional)"}
          </Text>
          <ChipRow>
            <Chip
              label="None"
              active={!value.branchId}
              onPress={() =>
                onChange({
                  ...value,
                  branchId: "",
                  zoneId: value.role === Role.STATE_PASTOR ? "" : value.zoneId,
                })
              }
            />
            {branches.map((branch) => (
              <Chip
                key={branch.id}
                label={
                  branch.scopeName
                    ? `${branch.name} · ${branch.scopeName}`
                    : branch.name
                }
                active={value.branchId === branch.id}
                onPress={() =>
                  onChange({
                    ...value,
                    branchId: branch.id,
                    zoneId: branch.zoneId ?? "",
                  })
                }
              />
            ))}
          </ChipRow>
        </>
      ) : null}
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  fieldCaption: {
    ...typography.caption,
    color: palette.textMuted,
  },
  fieldHint: {
    ...typography.footnote,
    color: palette.textMuted,
    marginTop: -spacing.xs,
    marginBottom: spacing.xs,
  },
});
