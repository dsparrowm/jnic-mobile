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
  actingRole?: Role | null;
  regionId: string;
  stateId: string;
  zoneId: string;
  districtId: string;
  branchId: string;
};

const ACTING_ROLE_OPTIONS: Partial<Record<Role, Role[]>> = {
  [Role.RESIDENT_PASTOR]: [
    Role.REGIONAL_PASTOR,
    Role.STATE_PASTOR,
    Role.ZONAL_PASTOR,
    Role.DISTRICT_PASTOR,
  ],
  [Role.REGIONAL_PASTOR]: [
    Role.STATE_PASTOR,
    Role.ZONAL_PASTOR,
    Role.DISTRICT_PASTOR,
  ],
  [Role.STATE_PASTOR]: [Role.ZONAL_PASTOR, Role.DISTRICT_PASTOR],
  [Role.ZONAL_PASTOR]: [Role.DISTRICT_PASTOR],
};

function clearActingSeatAssignments(value: OrgForm): OrgForm {
  const next = { ...value };
  if (value.role === Role.RESIDENT_PASTOR) {
    next.regionId = "";
    next.stateId = "";
    next.zoneId = "";
    next.districtId = "";
  } else if (value.role === Role.REGIONAL_PASTOR) {
    next.stateId = "";
    next.zoneId = "";
    next.districtId = "";
  } else if (value.role === Role.STATE_PASTOR) {
    next.zoneId = "";
    next.districtId = "";
  } else if (value.role === Role.ZONAL_PASTOR) {
    next.districtId = "";
  }
  return next;
}

function actingOptionLabel(role: Role) {
  return formatRole(role).replace(/\s+Pastor$/, "");
}

function formForPrimaryRoleChange(value: OrgForm, role: Role): OrgForm {
  const promoteActingSeat = value.actingRole === role;
  return {
    role,
    actingRole: null,
    regionId:
      promoteActingSeat && role === Role.REGIONAL_PASTOR ? value.regionId : "",
    stateId:
      promoteActingSeat && role === Role.STATE_PASTOR ? value.stateId : "",
    zoneId:
      promoteActingSeat && role === Role.ZONAL_PASTOR ? value.zoneId : "",
    districtId:
      promoteActingSeat && role === Role.DISTRICT_PASTOR ? value.districtId : "",
    branchId: "",
  };
}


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
            stateId: state.id,
            stateName: state.name,
            regionId: state.regionId,
          })),
        ),
      ),
    [orgTree],
  );

  const actingOptions = value.role
    ? (ACTING_ROLE_OPTIONS[value.role] ?? [])
    : [];

  const actingStates = useMemo(() => {
    if (value.role === Role.REGIONAL_PASTOR && value.regionId) {
      return (
        regions.find((region) => region.id === value.regionId)?.states ?? []
      );
    }
    return orgTree;
  }, [orgTree, regions, value.role, value.regionId]);

  const actingZones = useMemo(
    () =>
      orgTree.flatMap((state) =>
        state.zones.map((zone) => ({
          ...zone,
          stateName: state.name,
          regionId: state.regionId,
        })),
      ).filter((zone) => {
        if (value.role === Role.STATE_PASTOR && value.stateId) {
          return zone.stateId === value.stateId;
        }
        if (value.role === Role.REGIONAL_PASTOR && value.regionId) {
          return zone.regionId === value.regionId;
        }
        return true;
      }),
    [orgTree, value.role, value.stateId, value.regionId],
  );

  const actingDistricts = useMemo(
    () =>
      allDistricts.filter((district) => {
        if (value.role === Role.ZONAL_PASTOR && value.zoneId) {
          return district.zoneId === value.zoneId;
        }
        if (value.role === Role.STATE_PASTOR && value.stateId) {
          return district.stateId === value.stateId;
        }
        if (value.role === Role.REGIONAL_PASTOR && value.regionId) {
          return district.regionId === value.regionId;
        }
        return true;
      }),
    [allDistricts, value.role, value.zoneId, value.stateId, value.regionId],
  );

  const branches = useMemo((): BranchOption[] => {
    const zoneBranches = (
      zone: OrgState["zones"][number],
      scopePrefix?: string,
    ): BranchOption[] => [
      ...zone.branches.map((branch) => ({
        ...branch,
        scopeName: [scopePrefix, zone.name].filter(Boolean).join(" · ") as
          | string
          | null,
      })),
      ...zone.districts.flatMap((district) =>
        district.branches.map((branch) => ({
          ...branch,
          scopeName: [scopePrefix, zone.name, district.name]
            .filter(Boolean)
            .join(" · ") as string | null,
        })),
      ),
    ];
    const stateBranches = (
      state: OrgState,
      includeStateName = false,
    ): BranchOption[] => [
      ...state.zones.flatMap((zone) =>
        zoneBranches(zone, includeStateName ? state.name : undefined),
      ),
      ...(state.branches ?? []).map((branch) => ({
        ...branch,
        scopeName: includeStateName ? state.name : null,
      })),
    ];
    if (value.role === Role.RESIDENT_PASTOR) {
      return orgTree.flatMap((state) => stateBranches(state, true));
    }
    if (value.role === Role.REGIONAL_PASTOR) {
      return orgTree
        .filter((state) => state.regionId === value.regionId)
        .flatMap((state) => stateBranches(state, true));
    }
    if (value.role === Role.MEMBER) {
      return orgTree.flatMap((state) => [
        ...state.zones.flatMap((zone) => zoneBranches(zone)),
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
      const zoned = zones.flatMap((zone) => zoneBranches(zone));
      const unzoned = (stateRecord?.branches ?? []).map((branch) => ({
        ...branch,
        scopeName: null as string | null,
      }));
      return [...zoned, ...unzoned];
    }
    const zone = zones.find((z) => z.id === value.zoneId);
    return zone ? zoneBranches(zone) : [];
  }, [orgTree, allDistricts, stateRecord?.branches, value.role, value.regionId, value.districtId, value.zoneId, zones]);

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
    value.role === Role.RESIDENT_PASTOR ||
    value.role === Role.REGIONAL_PASTOR ||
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
            onPress={() => {
              if (value.role !== role) {
                onChange(formForPrimaryRoleChange(value, role));
              }
            }}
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
                    regionId: "",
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

      {actingOptions.length > 0 ? (
        <>
          <Text style={styles.fieldCaption}>Acting seat (optional)</Text>
          <ChipRow wrap>
            <Chip
              label="None"
              active={!value.actingRole}
              onPress={() =>
                onChange({
                  ...clearActingSeatAssignments(value),
                  actingRole: null,
                })
              }
            />
            {actingOptions.map((role) => (
              <Chip
                key={role}
                label={actingOptionLabel(role)}
                active={value.actingRole === role}
                onPress={() =>
                  onChange({
                    ...clearActingSeatAssignments(value),
                    actingRole: role,
                  })
                }
              />
            ))}
          </ChipRow>
        </>
      ) : null}

      {value.actingRole === Role.REGIONAL_PASTOR ? (
        <>
          <Text style={styles.fieldCaption}>Acting region</Text>
          <ChipRow>
            {regions.map((region) => (
              <Chip
                key={region.id}
                label={region.name}
                active={value.regionId === region.id}
                onPress={() => onChange({ ...value, regionId: region.id })}
              />
            ))}
          </ChipRow>
        </>
      ) : null}

      {value.actingRole === Role.STATE_PASTOR ? (
        <>
          <Text style={styles.fieldCaption}>Acting state</Text>
          <ChipRow>
            {actingStates.map((state) => (
              <Chip
                key={state.id}
                label={state.name}
                active={value.stateId === state.id}
                onPress={() => onChange({ ...value, stateId: state.id })}
              />
            ))}
          </ChipRow>
        </>
      ) : null}

      {value.actingRole === Role.ZONAL_PASTOR ? (
        <>
          <Text style={styles.fieldCaption}>Acting zone</Text>
          <ChipRow>
            {actingZones.map((zone) => (
              <Chip
                key={zone.id}
                label={`${zone.name} · ${zone.stateName}`}
                active={value.zoneId === zone.id}
                onPress={() => onChange({ ...value, zoneId: zone.id })}
              />
            ))}
          </ChipRow>
        </>
      ) : null}

      {value.actingRole === Role.DISTRICT_PASTOR ? (
        <>
          <Text style={styles.fieldCaption}>Acting district</Text>
          <ChipRow>
            {actingDistricts.map((district) => (
              <Chip
                key={district.id}
                label={`${district.name} · ${district.zoneName}`}
                active={value.districtId === district.id}
                onPress={() => onChange({ ...value, districtId: district.id })}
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
