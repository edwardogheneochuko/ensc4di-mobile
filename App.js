import React, { useState, useCallback, useEffect, useMemo } from "react";

import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";

import { StatusBar } from "expo-status-bar";

const API_BASE_URL = "https://ensc4di-backend.onrender.com";

const LIGHT_COLORS = {
  bg: "#F3F7FB",
  nav: "#EAF1F7",
  card: "#FFFFFF",
  cardSoft: "#F8FBFF",
  line: "#D9E5F1",
  text: "#163143",
  textMuted: "#5E7A8A",
  textSoft: "#7B93A4",
  primary: "#1E7A8C",
  primaryDeep: "#0F4F5F",
  primarySoft: "#E8F7FA",
  accent: "#2F9E8A",
  accentSoft: "#EAFBF7",
  warning: "#DF8A46",
  warningSoft: "#FFF3E7",
  danger: "#C85F5F",
  dangerSoft: "#FDECEC",
  silver: "#EDF3F8",
  overlay: "rgba(16, 58, 77, 0.08)",
};

const DARK_COLORS = {
  bg: "#0B1720",
  nav: "#132430",
  card: "#112931",
  cardSoft: "#16333D",
  line: "#254957",
  text: "#E9F3F7",
  textMuted: "#A5C0CD",
  textSoft: "#8BA9B8",
  primary: "#64D1D2",
  primaryDeep: "#A7F6F7",
  primarySoft: "#123D49",
  accent: "#6CE3B0",
  accentSoft: "#16372F",
  warning: "#F3B66C",
  warningSoft: "#382A18",
  danger: "#FF8E8E",
  dangerSoft: "#3B1F2D",
  silver: "#214150",
  overlay: "rgba(0, 0, 0, 0.26)",
};

function prettify(name) {
  return name
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function Chip({ active, onPress, children }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>
        {children}
      </Text>
    </TouchableOpacity>
  );
}

function SectionLabel({ children }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

function ProbBar({ label, value, highlight }) {
  const pct = Math.round(value * 100);

  return (
    <View style={styles.barWrap}>
      <View style={styles.barMetaRow}>
        <Text
          style={[
            styles.barLabel,
            highlight && styles.barLabelHighlight,
          ]}
        >
          {prettify(label)}
        </Text>

        <Text style={styles.barValue}>{pct}%</Text>
      </View>

      <View style={styles.barTrack}>
        <View
          style={[
            styles.barFill,
            { width: `${pct}%` },
            highlight
              ? styles.barFillPrimary
              : styles.barFillSecondary,
          ]}
        />
      </View>
    </View>
  );
}

function BranchCard({ branch, isTop }) {
  const positive = branch.raw_score >= 0;

  return (
    <View
      style={[
        styles.branchCard,
        isTop && styles.branchCardTop,
      ]}
    >
      <View style={styles.branchHeaderRow}>
        <Text style={styles.branchName}>
          {prettify(branch.disease)}
        </Text>

        <Text
          style={[
            styles.branchScore,
            positive
              ? styles.branchScorePositive
              : styles.branchScoreNegative,
          ]}
        >
          {branch.raw_score.toFixed(3)}
        </Text>
      </View>

      {branch.top_features.map((f) => (
        <Text
          key={f.feature}
          style={styles.branchFeature}
        >
          {prettify(f.feature)}:{" "}
          {f.shap_value >= 0 ? "+" : ""}
          {f.shap_value.toFixed(3)}
        </Text>
      ))}
    </View>
  );
}

function StatCard({
  label,
  value,
  tone = "primary",
}) {
  return (
    <View
      style={[
        styles.statCard,
        tone === "success"
          ? styles.statCardSuccess
          : tone === "warning"
          ? styles.statCardWarning
          : styles.statCardPrimary,
      ]}
    >
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);

  // Render backend
  const [apiBase] = useState(API_BASE_URL);

  const [tab, setTab] = useState("intake");

  const palette = darkMode
    ? DARK_COLORS
    : LIGHT_COLORS;

  const [allSymptoms, setAllSymptoms] = useState([]);
  const [symptomsLoading, setSymptomsLoading] =
    useState(false);
  const [symptomsError, setSymptomsError] =
    useState(null);

  const [search, setSearch] = useState("");
  const [sx, setSx] = useState({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const [archData, setArchData] = useState(null);
  const [archLoading, setArchLoading] =
    useState(false);
  const [archError, setArchError] = useState(null);

  /*
   * Load the 132 real symptoms from Render
   */
  const loadSymptomList = useCallback(async () => {
    setSymptomsLoading(true);
    setSymptomsError(null);

    try {
      const res = await fetch(
        `${apiBase}/api/symptom_list`
      );

      if (!res.ok) {
        throw new Error(
          `Server returned ${res.status}`
        );
      }

      const data = await res.json();

      setAllSymptoms(data.symptoms || []);
    } catch (e) {
      setSymptomsError(
        `Couldn't load the symptom list from the deployed API. ${e.message}`
      );
    } finally {
      setSymptomsLoading(false);
    }
  }, [apiBase]);

  /*
   * Automatically load symptoms when app starts
   */
  useEffect(() => {
    loadSymptomList();
  }, [loadSymptomList]);

  const toggleSx = (key) => {
    setSx((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  const selectedCount =
    Object.values(sx).filter(Boolean).length;

  const filteredSymptoms = useMemo(() => {
    const selected = allSymptoms.filter(
      (s) => sx[s]
    );

    const rest = allSymptoms.filter(
      (s) =>
        !sx[s] &&
        (!search ||
          s
            .toLowerCase()
            .includes(search.toLowerCase()))
    );

    return [...selected, ...rest];
  }, [allSymptoms, sx, search]);

  /*
   * Send patient symptoms to Render backend
   */
  const runDiagnosis = useCallback(async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch(
        `${apiBase}/api/diagnose`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(sx),
        }
      );

      if (!res.ok) {
        throw new Error(
          `Server returned ${res.status}`
        );
      }

      const data = await res.json();

      setResult(data);
    } catch (e) {
      setError(
        `Couldn't reach the ENSC4DI backend. ${e.message}`
      );
    } finally {
      setLoading(false);
    }
  }, [apiBase, sx]);

  /*
   * Load architecture information
   */
  const loadArchitecture = useCallback(async () => {
    setArchLoading(true);
    setArchError(null);

    try {
      const res = await fetch(
        `${apiBase}/api/diseases`
      );

      if (!res.ok) {
        throw new Error(
          `Server returned ${res.status}`
        );
      }

      const data = await res.json();

      setArchData(data);
    } catch (e) {
      setArchError(
        `Couldn't reach the ENSC4DI backend. ${e.message}`
      );
    } finally {
      setArchLoading(false);
    }
  }, [apiBase]);

  const openArchitectureTab = () => {
    setTab("architecture");

    if (!archData && !archLoading) {
      loadArchitecture();
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.safe,
        { backgroundColor: palette.bg },
      ]}
    >
      <StatusBar
        style={darkMode ? "light" : "dark"}
      />

      {showWelcome ? (
        <View
          style={[
            styles.welcomeScreen,
            { backgroundColor: palette.bg },
          ]}
        >
          <View
            style={[
              styles.welcomeHeader,
              { backgroundColor: palette.card },
            ]}
          >
            <View
              style={[
                styles.logoBadge,
                {
                  backgroundColor:
                    palette.primarySoft,
                },
              ]}
            >
              <Text
                style={[
                  styles.logoText,
                  { color: palette.primaryDeep },
                ]}
              >
                H
              </Text>
            </View>

            <Text
              style={[
                styles.welcomeBadge,
                {
                  color: palette.primaryDeep,
                  backgroundColor:
                    palette.primarySoft,
                },
              ]}
            >
              Hospital dashboard
            </Text>
          </View>

          <View
            style={[
              styles.welcomeCard,
              { backgroundColor: palette.card },
            ]}
          >
            <Text
              style={[
                styles.welcomeTitle,
                { color: palette.text },
              ]}
            >
              CarePoint Clinical Suite
            </Text>

            <Text
              style={[
                styles.welcomeSubtitle,
                { color: palette.textMuted },
              ]}
            >
              Patient triage, symptom intake,
              and explainable clinical review
              in one secure hospital workflow.
            </Text>

            <View style={styles.welcomeInfoRow}>
              <View
                style={[
                  styles.infoPill,
                  {
                    backgroundColor:
                      palette.primarySoft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.infoPillText,
                    {
                      color:
                        palette.primaryDeep,
                    },
                  ]}
                >
                  24/7 monitoring
                </Text>
              </View>

              <View
                style={[
                  styles.infoPill,
                  {
                    backgroundColor:
                      palette.accentSoft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.infoPillText,
                    {
                      color: palette.accent,
                    },
                  ]}
                >
                  Live triage
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.themeToggle,
                {
                  backgroundColor:
                    palette.nav,
                  borderColor: palette.line,
                },
              ]}
            >
              <Text
                style={[
                  styles.themeLabel,
                  {
                    color: palette.textMuted,
                  },
                ]}
              >
                Theme
              </Text>

              <TouchableOpacity
                onPress={() =>
                  setDarkMode((v) => !v)
                }
                style={[
                  styles.toggleButton,
                  {
                    backgroundColor:
                      palette.card,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.toggleButtonText,
                    { color: palette.text },
                  ]}
                >
                  {darkMode ? "Dark" : "Light"}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() =>
                setShowWelcome(false)
              }
              style={[
                styles.primaryBtn,
                {
                  backgroundColor:
                    palette.primaryDeep,
                },
              ]}
            >
              <Text
                style={styles.primaryBtnText}
              >
                Enter dashboard
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.page,
            { backgroundColor: palette.bg },
          ]}
        >
          {/* HEADER */}
          <View
            style={[
              styles.headerShell,
              {
                backgroundColor:
                  palette.card,
                shadowColor:
                  palette.overlay,
                borderBottomColor:
                  palette.line,
              },
            ]}
          >
            <View style={styles.topRow}>
              <View style={styles.brandWrap}>
                <View
                  style={[
                    styles.logoBadge,
                    {
                      backgroundColor:
                        palette.primarySoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.logoText,
                      {
                        color:
                          palette.primaryDeep,
                      },
                    ]}
                  >
                    H
                  </Text>
                </View>

                <View>
                  <Text
                    style={[
                      styles.hospitalName,
                      {
                        color: palette.text,
                      },
                    ]}
                  >
                    CarePoint Hospital
                  </Text>

                  <Text
                    style={[
                      styles.hospitalMeta,
                      {
                        color:
                          palette.textMuted,
                      },
                    ]}
                  >
                    ENSC4DI Clinical Decision Support
                  </Text>
                </View>
              </View>

              <View style={styles.headerActions}>
                <TouchableOpacity
                  onPress={() =>
                    setDarkMode((v) => !v)
                  }
                  style={[
                    styles.themeChip,
                    {
                      backgroundColor:
                        palette.nav,
                      borderColor:
                        palette.line,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.themeChipText,
                      {
                        color:
                          palette.text,
                      },
                    ]}
                  >
                    {darkMode ? "Dark" : "Light"}
                  </Text>
                </TouchableOpacity>

                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor:
                        palette.accentSoft,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor:
                          palette.accent,
                      },
                    ]}
                  />

                  <Text
                    style={[
                      styles.statusText,
                      {
                        color:
                          palette.accent,
                      },
                    ]}
                  >
                    Live
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.statsRow}>
              <StatCard
                label="Selected"
                value={String(selectedCount)}
                tone="primary"
              />

              <StatCard
                label="Priority"
                value={
                  selectedCount > 6
                    ? "High"
                    : "Routine"
                }
                tone={
                  selectedCount > 6
                    ? "warning"
                    : "success"
                }
              />

              <StatCard
                label="Status"
                value={
                  result ? "Ready" : "Idle"
                }
                tone={
                  result ? "success" : "primary"
                }
              />
            </View>
          </View>

          {/* TABS */}
          <View
            style={[
              styles.tabBar,
              {
                backgroundColor:
                  palette.nav,
              },
            ]}
          >
            <TouchableOpacity
              onPress={() =>
                setTab("intake")
              }
              style={[
                styles.tabBtn,
                tab === "intake" &&
                  styles.tabBtnActive,
                {
                  backgroundColor:
                    tab === "intake"
                      ? palette.card
                      : "transparent",
                },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  tab === "intake" &&
                    styles.tabTextActive,
                  {
                    color:
                      tab === "intake"
                        ? palette.primaryDeep
                        : palette.textMuted,
                  },
                ]}
              >
                Patient intake
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={openArchitectureTab}
              style={[
                styles.tabBtn,
                tab === "architecture" &&
                  styles.tabBtnActive,
                {
                  backgroundColor:
                    tab === "architecture"
                      ? palette.card
                      : "transparent",
                },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  tab === "architecture" &&
                    styles.tabTextActive,
                  {
                    color:
                      tab === "architecture"
                        ? palette.primaryDeep
                        : palette.textMuted,
                  },
                ]}
              >
                Architecture
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                setTab("settings")
              }
              style={[
                styles.tabBtn,
                tab === "settings" &&
                  styles.tabBtnActive,
                {
                  backgroundColor:
                    tab === "settings"
                      ? palette.card
                      : "transparent",
                },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  tab === "settings" &&
                    styles.tabTextActive,
                  {
                    color:
                      tab === "settings"
                        ? palette.primaryDeep
                        : palette.textMuted,
                  },
                ]}
              >
                Settings
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={
              styles.scrollContent
            }
          >
            {/* SETTINGS */}
            {tab === "settings" && (
              <View
                style={[
                  styles.panel,
                  {
                    backgroundColor:
                      palette.card,
                    shadowColor:
                      palette.overlay,
                    borderColor:
                      palette.line,
                  },
                ]}
              >
                <SectionLabel>
                  Backend connection
                </SectionLabel>

                <View
                  style={[
                    styles.connectedBox,
                    {
                      backgroundColor:
                        palette.accentSoft,
                      borderColor:
                        palette.accent,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor:
                          palette.accent,
                      },
                    ]}
                  />

                  <View
                    style={{
                      flex: 1,
                    }}
                  >
                    <Text
                      style={[
                        styles.connectedTitle,
                        {
                          color:
                            palette.text,
                        },
                      ]}
                    >
                      ENSC4DI backend
                    </Text>

                    <Text
                      style={[
                        styles.connectedUrl,
                        {
                          color:
                            palette.textMuted,
                        },
                      ]}
                    >
                      {apiBase}
                    </Text>
                  </View>
                </View>

                <Text
                  style={[
                    styles.helperText,
                    {
                      color:
                        palette.textMuted,
                    },
                  ]}
                >
                  The mobile app is connected to
                  the deployed Render backend.
                  No computer or local Wi-Fi
                  connection is required.
                </Text>

                <TouchableOpacity
                  onPress={loadSymptomList}
                  style={[
                    styles.secondaryBtn,
                    {
                      backgroundColor:
                        palette.primarySoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.secondaryBtnText,
                      {
                        color:
                          palette.primaryDeep,
                      },
                    ]}
                  >
                    Test / Reload Backend
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* PATIENT INTAKE */}
            {tab === "intake" && (
              <View>
                <View
                  style={[
                    styles.panel,
                    {
                      backgroundColor:
                        palette.card,
                      shadowColor:
                        palette.overlay,
                      borderColor:
                        palette.line,
                    },
                  ]}
                >
                  <View
                    style={
                      styles.panelHeaderRow
                    }
                  >
                    <Text
                      style={[
                        styles.panelTitle,
                        {
                          color:
                            palette.text,
                        },
                      ]}
                    >
                      Patient intake
                    </Text>

                    <Text
                      style={[
                        styles.panelPill,
                        {
                          color:
                            palette.primaryDeep,
                          backgroundColor:
                            palette.primarySoft,
                        },
                      ]}
                    >
                      {allSymptoms.length} symptoms
                    </Text>
                  </View>

                  {symptomsLoading && (
                    <ActivityIndicator
                      color={palette.primary}
                      style={{
                        marginTop: 16,
                      }}
                    />
                  )}

                  {symptomsError && (
                    <Text
                      style={[
                        styles.errorText,
                        {
                          color:
                            palette.danger,
                        },
                      ]}
                    >
                      {symptomsError}
                    </Text>
                  )}

                  {allSymptoms.length > 0 && (
                    <>
                      <TextInput
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Search symptoms…"
                        placeholderTextColor={
                          palette.textSoft
                        }
                        style={[
                          styles.input,
                          {
                            backgroundColor:
                              palette.cardSoft,
                            borderColor:
                              palette.line,
                            color:
                              palette.text,
                          },
                        ]}
                      />

                      <Text
                        style={[
                          styles.helperText,
                          {
                            color:
                              palette.textMuted,
                          },
                        ]}
                      >
                        {selectedCount} selected
                      </Text>

                      <View
                        style={styles.chipWrap}
                      >
                        {filteredSymptoms
                          .slice(0, 60)
                          .map((s) => (
                            <Chip
                              key={s}
                              active={!!sx[s]}
                              onPress={() =>
                                toggleSx(s)
                              }
                            >
                              {prettify(s)}
                            </Chip>
                          ))}
                      </View>

                      {filteredSymptoms.length >
                        60 && (
                        <Text
                          style={[
                            styles.helperText,
                            {
                              color:
                                palette.textMuted,
                            },
                          ]}
                        >
                          +
                          {filteredSymptoms.length -
                            60}{" "}
                          more — refine search
                          to see all options
                        </Text>
                      )}
                    </>
                  )}

                  <TouchableOpacity
                    onPress={runDiagnosis}
                    disabled={
                      loading ||
                      selectedCount === 0
                    }
                    style={[
                      styles.primaryBtn,
                      {
                        backgroundColor:
                          palette.primaryDeep,
                      },
                      (loading ||
                        selectedCount ===
                          0) &&
                        styles.primaryBtnDisabled,
                    ]}
                  >
                    {loading ? (
                      <ActivityIndicator
                        color="#FFFFFF"
                      />
                    ) : (
                      <Text
                        style={
                          styles.primaryBtnText
                        }
                      >
                        Run diagnostic encounter
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>

                {error && (
                  <Text
                    style={[
                      styles.errorText,
                      {
                        color:
                          palette.danger,
                      },
                    ]}
                  >
                    {error}
                  </Text>
                )}

                {/* RESULTS */}
                {result && (
                  <View
                    style={[
                      styles.resultPanel,
                      {
                        backgroundColor:
                          palette.card,
                        shadowColor:
                          palette.overlay,
                        borderColor:
                          palette.line,
                      },
                    ]}
                  >
                    {result.human_in_the_loop
                      ?.flagged && (
                      <View
                        style={[
                          styles.reviewBanner,
                          {
                            backgroundColor:
                              palette.dangerSoft,
                            borderColor:
                              palette.danger,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.reviewBannerTitle,
                            {
                              color:
                                palette.danger,
                            },
                          ]}
                        >
                          ⚠ Human review required
                        </Text>

                        {(
                          result
                            .human_in_the_loop
                            .reasons || []
                        ).map(
                          (r, i) => (
                            <Text
                              key={i}
                              style={[
                                styles.reviewBannerText,
                                {
                                  color:
                                    palette.text,
                                },
                              ]}
                            >
                              • {r}
                            </Text>
                          )
                        )}
                      </View>
                    )}

                    <View
                      style={[
                        styles.resultHeader,
                        {
                          backgroundColor:
                            palette.primarySoft,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.resultLabel,
                          {
                            color:
                              palette.textMuted,
                          },
                        ]}
                      >
                        Most likely diagnosis
                      </Text>

                      <Text
                        style={[
                          styles.resultName,
                          {
                            color:
                              palette.primaryDeep,
                          },
                        ]}
                      >
                        {prettify(
                          result.predicted
                        )}
                      </Text>

                      <Text
                        style={[
                          styles.resultConfidence,
                          {
                            color:
                              palette.textMuted,
                          },
                        ]}
                      >
                        Confidence{" "}
                        {Math.round(
                          (result.confidence ||
                            result
                              .fused_probs?.[0]
                              ?.probability ||
                            0) * 100
                        )}
                        %
                      </Text>
                    </View>

                    <SectionLabel>
                      Top candidate probabilities
                    </SectionLabel>

                    <View
                      style={
                        styles.probabilityList
                      }
                    >
                      {(
                        result.fused_probs ||
                        []
                      )
                        .slice(0, 8)
                        .map((p) => (
                          <ProbBar
                            key={p.disease}
                            label={p.disease}
                            value={
                              p.probability
                            }
                            highlight={
                              p.disease ===
                              result.predicted
                            }
                          />
                        ))}
                    </View>

                    <SectionLabel>
                      Decision support
                    </SectionLabel>

                    <Text
                      style={[
                        styles.caseSummary,
                        {
                          color:
                            palette.text,
                        },
                      ]}
                    >
                      The symbolic reasoner
                      independently predicts{" "}
                      <Text
                        style={[
                          styles.caseSummaryAccent,
                          {
                            color:
                              palette.primaryDeep,
                          },
                        ]}
                      >
                        {prettify(
                          result
                            .symbolic_reasoner
                            ?.tree_prediction ||
                            ""
                        )}
                      </Text>
                      {result
                        .symbolic_reasoner
                        ?.agrees_with_fusion
                        ? " and agrees with the fused result."
                        : " and disagrees with the fused result."}
                    </Text>

                    <SectionLabel>
                      Clinical summary
                    </SectionLabel>

                    <Text
                      style={[
                        styles.explanationText,
                        {
                          color:
                            palette.text,
                          backgroundColor:
                            palette.cardSoft,
                          borderColor:
                            palette.line,
                        },
                      ]}
                    >
                      {result.medical_llm ||
                        "No clinical summary returned."}
                    </Text>

                    <SectionLabel>
                      Patient-friendly explanation
                    </SectionLabel>

                    <Text
                      style={[
                        styles.explanationText,
                        {
                          marginTop: 8,
                          color:
                            palette.text,
                          backgroundColor:
                            palette.cardSoft,
                          borderColor:
                            palette.line,
                        },
                      ]}
                    >
                      {result.llm ||
                        "No patient explanation returned."}
                    </Text>

                    <SectionLabel>
                      Explained branch analysis
                    </SectionLabel>

                    <View
                      style={
                        styles.branchList
                      }
                    >
                      {(
                        result.explained_branches ||
                        []
                      ).map((b) => (
                        <BranchCard
                          key={b.disease}
                          branch={b}
                          isTop={
                            b.disease ===
                            result.predicted
                          }
                        />
                      ))}
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* ARCHITECTURE */}
            {tab === "architecture" && (
              <View
                style={[
                  styles.panel,
                  {
                    backgroundColor:
                      palette.card,
                    shadowColor:
                      palette.overlay,
                    borderColor:
                      palette.line,
                  },
                ]}
              >
                <SectionLabel>
                  Pipeline architecture
                </SectionLabel>

                {archLoading && (
                  <ActivityIndicator
                    color={palette.primary}
                    style={{
                      marginTop: 20,
                    }}
                  />
                )}

                {archError && (
                  <Text
                    style={[
                      styles.errorText,
                      {
                        color:
                          palette.danger,
                      },
                    ]}
                  >
                    {archError}
                  </Text>
                )}

                {archData && (
                  <View>
                    <Text
                      style={[
                        styles.helperText,
                        {
                          color:
                            palette.textMuted,
                        },
                      ]}
                    >
                      {archData.data_source}
                    </Text>

                    <Text
                      style={[
                        styles.helperText,
                        {
                          marginTop: 6,
                          color:
                            palette.textMuted,
                        },
                      ]}
                    >
                      Symbolic-reasoner surrogate
                      fidelity:{" "}
                      {(
                        archData
                          .surrogate_fidelity *
                        100
                      ).toFixed(1)}
                      %
                      {"  •  "}
                      {archData.diseases.length}
                      disease branches + anomaly
                      detection
                    </Text>

                    <SectionLabel>
                      Rule preview
                    </SectionLabel>

                    <View
                      style={[
                        styles.codeBlock,
                        {
                          backgroundColor:
                            palette.cardSoft,
                          borderColor:
                            palette.line,
                        },
                      ]}
                    >
                      {(
                        archData.rules_preview ||
                        []
                      ).map((line, i) => (
                        <Text
                          key={i}
                          style={[
                            styles.codeLine,
                            {
                              color:
                                palette.textMuted,
                            },
                          ]}
                        >
                          {line}
                        </Text>
                      ))}
                    </View>

                    <SectionLabel>
                      All disease branches
                    </SectionLabel>

                    {archData.diseases.map(
                      (d) => (
                        <View
                          key={d.name}
                          style={[
                            styles.ruleCard,
                            {
                              backgroundColor:
                                palette.cardSoft,
                              borderColor:
                                palette.line,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.ruleCluster,
                              {
                                color:
                                  palette.primaryDeep,
                              },
                            ]}
                          >
                            {prettify(d.name)}
                          </Text>

                          <Text
                            style={[
                              styles.ruleCond,
                              {
                                color:
                                  palette.text,
                              },
                            ]}
                          >
                            features:{" "}
                            {d.features
                              .map(prettify)
                              .join(", ")}
                          </Text>
                        </View>
                      )
                    )}

                    <TouchableOpacity
                      onPress={
                        loadArchitecture
                      }
                      style={[
                        styles.secondaryBtn,
                        {
                          backgroundColor:
                            palette.primarySoft,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.secondaryBtnText,
                          {
                            color:
                              palette.primaryDeep,
                          },
                        ]}
                      >
                        Refresh
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },

  page: {
    flex: 1,
  },

  welcomeScreen: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 22,
    paddingVertical: 28,
  },

  welcomeHeader: {
    alignItems: "center",
    marginBottom: 18,
  },

  welcomeBadge: {
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },

  welcomeCard: {
    borderRadius: 28,
    padding: 22,
    shadowOffset: {
      width: 0,
      height: 12,
    },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 5,
  },

  welcomeTitle: {
    fontSize: 30,
    fontWeight: "800",
    marginBottom: 10,
  },

  welcomeSubtitle: {
    fontSize: 14,
    lineHeight: 22,
  },

  welcomeInfoRow: {
    flexDirection: "row",
    marginTop: 20,
    marginBottom: 18,
  },

  infoPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    marginRight: 10,
  },

  infoPillText: {
    fontSize: 11,
    fontWeight: "700",
  },

  themeToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18,
  },

  themeLabel: {
    fontSize: 12,
    fontWeight: "700",
  },

  toggleButton: {
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },

  toggleButtonText: {
    fontSize: 12,
    fontWeight: "800",
  },

  headerShell: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowOffset: {
      width: 0,
      height: 12,
    },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 6,
  },

  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  brandWrap: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  logoBadge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  logoText: {
    fontSize: 20,
    fontWeight: "800",
  },

  hospitalName: {
    fontSize: 20,
    fontWeight: "800",
  },

  hospitalMeta: {
    fontSize: 12,
    marginTop: 2,
  },

  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },

  themeChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginRight: 10,
  },

  themeChipText: {
    fontSize: 11,
    fontWeight: "700",
  },

  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },

  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },

  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
  },

  statCard: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginHorizontal: 4,
  },

  statCardPrimary: {
    backgroundColor:
      LIGHT_COLORS.primarySoft,
  },

  statCardSuccess: {
    backgroundColor:
      LIGHT_COLORS.accentSoft,
  },

  statCardWarning: {
    backgroundColor:
      LIGHT_COLORS.warningSoft,
  },

  statLabel: {
    color: LIGHT_COLORS.textMuted,
    fontSize: 11,
    marginBottom: 5,
  },

  statValue: {
    color: LIGHT_COLORS.text,
    fontSize: 18,
    fontWeight: "800",
  },

  tabBar: {
    flexDirection: "row",
    marginHorizontal: 18,
    marginTop: 16,
    borderRadius: 16,
    padding: 6,
  },

  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
  },

  tabBtnActive: {
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },

  tabText: {
    fontSize: 12,
    fontWeight: "700",
  },

  tabTextActive: {
    fontWeight: "800",
  },

  scroll: {
    flex: 1,
  },

  scrollContent: {
    padding: 18,
    paddingBottom: 50,
  },

  panel: {
    borderRadius: 22,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },

  panelHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  panelTitle: {
    fontSize: 22,
    fontWeight: "800",
  },

  panelPill: {
    fontSize: 11,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    fontWeight: "700",
  },

  sectionLabel: {
    color: LIGHT_COLORS.textSoft,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    fontWeight: "700",
    marginBottom: 10,
    marginTop: 6,
  },

  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 12,
  },

  helperText: {
    fontSize: 12,
    lineHeight: 18,
  },

  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 10,
    marginBottom: 14,
  },

  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: LIGHT_COLORS.line,
    backgroundColor:
      LIGHT_COLORS.cardSoft,
    marginRight: 8,
    marginBottom: 8,
  },

  chipActive: {
    backgroundColor:
      LIGHT_COLORS.primarySoft,
    borderColor:
      LIGHT_COLORS.primary,
  },

  chipText: {
    color: LIGHT_COLORS.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },

  chipTextActive: {
    color: LIGHT_COLORS.primaryDeep,
  },

  primaryBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 18,
  },

  primaryBtnDisabled: {
    opacity: 0.55,
  },

  primaryBtnText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 14,
  },

  secondaryBtn: {
    alignSelf: "flex-start",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginTop: 12,
  },

  secondaryBtnText: {
    fontWeight: "700",
    fontSize: 12,
  },

  errorText: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12,
  },

  connectedBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },

  connectedTitle: {
    fontSize: 13,
    fontWeight: "800",
  },

  connectedUrl: {
    fontSize: 11,
    marginTop: 3,
  },

  resultPanel: {
    borderRadius: 22,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },

  reviewBanner: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 18,
  },

  reviewBannerTitle: {
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 4,
  },

  reviewBannerText: {
    fontSize: 12,
    lineHeight: 18,
  },

  resultHeader: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
  },

  resultLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 1,
    fontWeight: "700",
  },

  resultName: {
    fontSize: 26,
    fontWeight: "800",
    marginTop: 8,
  },

  resultConfidence: {
    fontSize: 12,
    marginTop: 8,
  },

  probabilityList: {
    marginBottom: 18,
  },

  barWrap: {
    marginBottom: 12,
  },

  barMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  barLabel: {
    color: LIGHT_COLORS.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },

  barLabelHighlight: {
    color: LIGHT_COLORS.primaryDeep,
    fontWeight: "800",
  },

  barValue: {
    color: LIGHT_COLORS.primaryDeep,
    fontSize: 11,
    fontWeight: "700",
  },

  barTrack: {
    height: 8,
    backgroundColor:
      LIGHT_COLORS.silver,
    borderRadius: 999,
    overflow: "hidden",
    marginTop: 6,
  },

  barFill: {
    height: 8,
    borderRadius: 999,
  },

  barFillPrimary: {
    backgroundColor:
      LIGHT_COLORS.primary,
  },

  barFillSecondary: {
    backgroundColor:
      LIGHT_COLORS.accent,
  },

  caseSummary: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 18,
  },

  caseSummaryAccent: {
    fontWeight: "800",
  },

  explanationText: {
    fontSize: 14,
    lineHeight: 22,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
  },

  branchList: {
    marginTop: 8,
  },

  branchCard: {
    backgroundColor:
      LIGHT_COLORS.cardSoft,
    borderWidth: 1,
    borderColor:
      LIGHT_COLORS.line,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },

  branchCardTop: {
    borderColor:
      LIGHT_COLORS.primary,
    backgroundColor:
      LIGHT_COLORS.primarySoft,
  },

  branchHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  branchName: {
    color: LIGHT_COLORS.text,
    fontSize: 13,
    fontWeight: "700",
    flex: 1,
  },

  branchScore: {
    fontSize: 11,
    fontWeight: "700",
  },

  branchScorePositive: {
    color: LIGHT_COLORS.accent,
  },

  branchScoreNegative: {
    color: LIGHT_COLORS.danger,
  },

  branchFeature: {
    color: LIGHT_COLORS.textMuted,
    fontSize: 11,
    fontFamily: "monospace",
    marginTop: 5,
  },

  codeBlock: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginTop: 6,
    marginBottom: 18,
  },

  codeLine: {
    fontSize: 10.5,
    fontFamily: "monospace",
    lineHeight: 15,
  },

  ruleCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },

  ruleCluster: {
    fontWeight: "800",
    fontSize: 13,
  },

  ruleCond: {
    fontSize: 11,
    marginTop: 4,
    fontFamily: "monospace",
  },
});