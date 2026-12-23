import {
  forecastViewSupported,
  formatAttemptResultForView,
  resultsForView,
  orderedResultStats,
  timeNeededToOvertake,
  sortResultsByColumn,
} from "../result";

describe("orderedResultStats", () => {
  it("returns best and average when average is applicable", () => {
    const eventId = "333";
    const format = { numberOfAttempts: 5, sortBy: "average" };
    expect(orderedResultStats(eventId, format, false)).toMatchObject([
      {
        name: "Average",
        field: "average",
        recordTagField: "averageRecordTag",
      },
      {
        name: "Best",
        field: "best",
        recordTagField: "singleRecordTag",
      },
    ]);
  });

  it("returns only best wen there is no average", () => {
    const eventId = "333mbf";
    const format = { numberOfAttempts: 2, sortBy: "best" };
    expect(orderedResultStats(eventId, format, false)).toMatchObject([
      {
        name: "Best",
        field: "best",
        recordTagField: "singleRecordTag",
      },
    ]);
  });

  it("returns extra columns when forecase view is enabled", () => {
    const eventId = "333";

    const formatAo5 = { numberOfAttempts: 5, sortBy: "average" };
    expect(orderedResultStats(eventId, formatAo5, true)).toMatchObject([
      {
        name: "Average",
        field: "average",
        recordTagField: "averageRecordTag",
      },
      {
        name: "Best",
        field: "best",
        recordTagField: "singleRecordTag",
      },
      { name: "For 1st", field: "forFirst" },
      { name: "For 3rd", field: "forAdvance" },
      { name: "BPA", field: "bestPossibleAverage" },
      { name: "WPA", field: "worstPossibleAverage" },
    ]);

    const formatMo3 = { numberOfAttempts: 3, sortBy: "average" };
    const advancementCondition = { level: 10 };
    expect(
      orderedResultStats(eventId, formatMo3, true, advancementCondition),
    ).toMatchObject([
      {
        name: "Mean",
        field: "average",
        recordTagField: "averageRecordTag",
      },
      {
        name: "Best",
        field: "best",
        recordTagField: "singleRecordTag",
      },
      { name: "For 1st", field: "forFirst" },
      { name: "For 10th", field: "forAdvance" },
    ]);
  });
});

describe("forecastViewSupported", () => {
  it("returns false for rounds sorted by best", () => {
    expect(
      forecastViewSupported({
        format: { sortBy: "best" },
        finished: false,
        advancementCondition: null,
      }),
    ).toEqual(false);
  });

  it("returns false for finished rounds", () => {
    expect(
      forecastViewSupported({
        format: { sortBy: "average" },
        finished: true,
        advancementCondition: null,
      }),
    ).toEqual(false);
  });

  it("returns true for finals and 'ranking' advancement type", () => {
    expect(
      forecastViewSupported({
        format: {
          sortBy: "average",
        },
        finished: false,
        advancementCondition: null,
      }),
    ).toEqual(true);

    expect(
      forecastViewSupported({
        format: {
          sortBy: "average",
        },
        finished: false,
        advancementCondition: { type: "ranking" },
      }),
    ).toEqual(true);

    expect(
      forecastViewSupported({
        format: {
          sortBy: "average",
        },
        finished: false,
        advancementCondition: { type: "limit" },
      }),
    ).toEqual(false);
  });
});

describe("formatAttemptResultForView", () => {
  it("Handles NA_VALUE and SUCCESS_VALUE", () => {
    expect(formatAttemptResultForView(-3, "333")).toEqual("N/A");
    expect(formatAttemptResultForView(-4, "333")).toEqual("SUCCESS");
    expect(formatAttemptResultForView(-1, "333")).toEqual("DNF");
  });
});

describe("resultsForView", () => {
  it("returns unaltered results if forecastView is not enabled", () => {
    const results = [
      {
        best: 1000,
        average: 1000,
        attempts: [{ result: 1000 }, { result: 1000 }, { result: 1000 }],
      },
    ];
    const event333 = "333";
    expect(resultsForView(results, event333, null, false)).toEqual(results);
  });

  it("computes projected average on all results", () => {
    const format = { numberOfAttempts: 3 };
    const results = [
      {
        attempts: [{ result: 1000 }, { result: 1200 }],
        best: 1000,
        average: 0,
      },
      {
        attempts: [{ result: 1300 }, { result: 1400 }, { result: 1500 }],
        best: 1300,
        average: 1400,
      },
      {
        attempts: [{ result: 2000 }, { result: 2200 }],
        best: 2000,
        average: 0,
      },
    ];
    const event333 = "333";

    const viewResults = resultsForView(results, event333, format, true);
    expect(viewResults[0].projectedAverage).toEqual(1100);
    expect(viewResults[1].projectedAverage).toEqual(1400);
    expect(viewResults[2].projectedAverage).toEqual(2100);
  });

  it("ranks results based on projected average and sets advancing properties for unclinched results", () => {
    const format = { numberOfAttempts: 3 };
    const results = [
      {
        ranking: 1,
        attempts: [{ result: 10 }, { result: 10 }, { result: 10 }],
        best: 10,
        average: 10,
        // Clinched
        advancing: true,
        advancingQuestionable: false,
      },
      {
        ranking: 2,
        attempts: [{ result: 2000 }, { result: 2000 }, { result: 2000 }],
        best: 2000,
        average: 2000,
        advancing: true,
        advancingQuestionable: true,
      },
      {
        ranking: 3,
        attempts: [{ result: 1100 }],
        best: 1100,
        average: 0,
        advancing: true,
        advancingQuestionable: true,
      },
      {
        ranking: 3,
        attempts: [{ result: 1100 }],
        best: 1100,
        average: 0,
        advancing: true,
        advancingQuestionable: true,
      },
      {
        ranking: 5,
        attempts: [{ result: 1600 }, { result: 1200 }],
        best: 1200,
        average: 0,
        advancing: false,
        advancingQuestionable: false,
      },
      {
        ranking: 6,
        attempts: [{ result: 1300 }],
        best: 1300,
        average: 0,
        advancing: false,
        advancingQuestionable: false,
      },
    ];
    const event333 = "333";

    const viewResults = resultsForView(results, event333, format, true);
    expect(viewResults[0]).toMatchObject({
      ranking: 1,
      attempts: [{ result: 10 }, { result: 10 }, { result: 10 }],
      best: 10,
      average: 10,
      projectedAverage: 10,
      advancing: true,
      advancingQuestionable: false,
    });
    expect(viewResults[1]).toMatchObject({
      ranking: 2,
      attempts: [{ result: 1100 }],
      best: 1100,
      average: 0,
      projectedAverage: 1100,
      advancing: true,
      advancingQuestionable: true,
    });
    expect(viewResults[2]).toMatchObject({
      ranking: 2,
      attempts: [{ result: 1100 }],
      best: 1100,
      average: 0,
      projectedAverage: 1100,
      advancing: true,
      advancingQuestionable: true,
    });
    expect(viewResults[3]).toMatchObject({
      ranking: 4,
      attempts: [{ result: 1300 }],
      best: 1300,
      average: 0,
      projectedAverage: 1300,
      advancing: false,
      advancingQuestionable: false,
    });
    expect(viewResults[4]).toMatchObject({
      ranking: 5,
      attempts: [{ result: 1600 }, { result: 1200 }],
      best: 1200,
      average: 0,
      projectedAverage: 1400,
      advancing: false,
      advancingQuestionable: false,
    });
    expect(viewResults[5]).toMatchObject({
      ranking: 6,
      attempts: [{ result: 2000 }, { result: 2000 }, { result: 2000 }],
      best: 2000,
      average: 2000,
      projectedAverage: 2000,
      advancing: false,
      advancingQuestionable: false,
    });
  });

  it("deesn't set forFirst/forAdvance for fewest moves", () => {
    const event333fm = "333fm";
    const format = { numberOfAttempts: 3 };
    const results = [
      {
        ranking: 1,
        attempts: [{ result: 20 }],
        best: 20,
        average: 0,
      },
      {
        ranking: 2,
        attempts: [{ result: 20 }],
        best: 20,
        average: 0,
      },
    ];
    const viewResults = resultsForView(results, event333fm, format, true);
    expect(viewResults[0]).toMatchObject({
      forFirst: 0,
      forAdvance: 0,
    });
    expect(viewResults[1]).toMatchObject({
      forFirst: 0,
      forAdvance: 0,
    });
  });

  it("sets forFirst/forAdvance based on times needed to achieve 1st/3rd", () => {
    const format = { numberOfAttempts: 3 };
    const results = [
      {
        ranking: 1,
        attempts: [{ result: 100 }],
        best: 100,
        average: 0,
      },
      {
        ranking: 2,
        attempts: [{ result: 101 }],
        best: 101,
        average: 0,
      },
      {
        ranking: 3,
        attempts: [{ result: 102 }],
        best: 102,
        average: 0,
      },
      {
        ranking: 4,
        attempts: [{ result: 103 }],
        best: 103,
        average: 0,
      },
      {
        ranking: 5,
        attempts: [{ result: 104 }, { result: 104 }, { result: 104 }],
        best: 104,
        average: 104,
      },
    ];
    const event333 = "333";
    const viewResults = resultsForView(results, event333, format, true, null);
    expect(viewResults[0]).toMatchObject({
      forFirst: 102,
      forAdvance: 106,
    });
    expect(viewResults[1]).toMatchObject({
      forFirst: 99,
      forAdvance: 105,
    });
    expect(viewResults[2]).toMatchObject({
      forFirst: 98,
      forAdvance: 104,
    });
    expect(viewResults[3]).toMatchObject({
      forFirst: 97,
      forAdvance: 101,
    });
    expect(viewResults[4]).toMatchObject({
      forFirst: 0,
      forAdvance: 0,
    });
  });

  it("sets for advance based on times needed to advance", () => {
    const event333 = "333";
    const advancementCondition = { type: "ranking", level: 2 };
    const format = { numberOfAttempts: 3 };
    const results = [
      {
        ranking: 1,
        attempts: [{ result: 100 }],
        best: 100,
        average: 0,
      },
      {
        ranking: 2,
        attempts: [{ result: 101 }],
        best: 101,
        average: 0,
      },
      {
        ranking: 3,
        attempts: [{ result: 102 }],
        best: 102,
        average: 0,
      },
    ];
    const viewResults = resultsForView(
      results,
      event333,
      format,
      true,
      advancementCondition,
    );
    expect(viewResults[0]).toMatchObject({
      forAdvance: 104,
    });
    expect(viewResults[1]).toMatchObject({
      forAdvance: 103,
    });
    expect(viewResults[2]).toMatchObject({
      forAdvance: 100,
    });
  });

  it("sets bestPossibleAverage and worstPossibleAverage after 4 attempts", () => {
    const format = { numberOfAttempts: 5 };
    const results = [
      {
        ranking: 1,
        attempts: [{ result: 100 }, { result: 200 }, { result: 300 }],
        best: 100,
        average: 0,
      },
      {
        ranking: 2,
        attempts: [
          { result: 100 },
          { result: 200 },
          { result: 300 },
          { result: 400 },
        ],
        best: 100,
        average: 0,
      },
      {
        ranking: 3,
        attempts: [
          { result: 100 },
          { result: 200 },
          { result: 300 },
          { result: 400 },
          { result: 500 },
        ],
        best: 100,
        average: 300,
      },
    ];
    const event333 = "333";
    const viewResults = resultsForView(results, event333, format, true, null);
    expect(viewResults[0]).toMatchObject({
      bestPossibleAverage: 0,
      worstPossibleAverage: 0,
    });
    expect(viewResults[1]).toMatchObject({
      bestPossibleAverage: 200,
      worstPossibleAverage: 300,
    });
    expect(viewResults[2]).toMatchObject({
      bestPossibleAverage: 0,
      worstPossibleAverage: 0,
    });
  });
});

describe("timeNeededToOvertake", () => {
  it("returns DNF if overtake result is skipped", () => {
    expect(timeNeededToOvertake(null, null, { projectedAverage: 0 })).toEqual(
      -1,
    );
  });

  it("handles projected average turning from a mean to an average", () => {
    const format = { numberOfAttempts: 5 };
    let result = { attempts: [{ result: 99 }, { result: 100 }], best: 99 };

    // Worst possible average beats overtake average
    expect(
      timeNeededToOvertake(result, format, { best: 10, projectedAverage: 101 }),
    ).toEqual(-1);
    // Worst possible average ties overtake average, wins on best
    expect(
      timeNeededToOvertake(result, format, {
        best: 100,
        projectedAverage: 100,
      }),
    ).toEqual(-1);

    result = { attempts: [{ result: 100 }, { result: -1 }], best: 100 };

    // Best possible average beats overtake average, loses on best
    expect(
      timeNeededToOvertake(result, format, {
        best: 100,
        projectedAverage: 110,
      }),
    ).toEqual(109);
    // Best possible average beats overtake average, wins on best
    expect(
      timeNeededToOvertake(result, format, {
        best: 101,
        projectedAverage: 110,
      }),
    ).toEqual(110);
    // Best possible average beats overtake average, overtake average incomplete
    expect(
      timeNeededToOvertake(result, format, { best: 50, projectedAverage: -1 }),
    ).toEqual(-4);
    // Best possible average ties overtake average
    expect(
      timeNeededToOvertake(result, format, { best: 50, projectedAverage: 100 }),
    ).toEqual(49);
    // Best possible average loses to overtake average
    expect(
      timeNeededToOvertake(result, format, { best: 50, projectedAverage: 50 }),
    ).toEqual(-3);

    result = { attempts: [{ result: -1 }, { result: -1 }], best: -1 };

    // Best possible average ties overtake average, overtake average incomplete
    expect(
      timeNeededToOvertake(result, format, { best: -1, projectedAverage: -1 }),
    ).toEqual(-4);
  });

  it("handles incomplete overtake results", () => {
    let overtakeResult = { best: 50, projectedAverage: -1 };
    const format = { numberOfAttempts: 5 };

    // Result wins on best
    expect(
      timeNeededToOvertake(
        { best: 49, projectedAverage: 49, attempts: [{ result: 49 }] },
        format,
        overtakeResult,
      ),
    ).toEqual(-1);
    // Worst possible average is complete
    expect(
      timeNeededToOvertake(
        {
          best: 100,
          projectedAverage: 100,
          attempts: [
            { result: 100 },
            { result: 100 },
            { result: 100 },
            { result: 100 },
          ],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(-1);
    // Both projected averages incomplete, win on best
    expect(
      timeNeededToOvertake(
        {
          best: 100,
          projectedAverage: -1,
          attempts: [
            { result: 100 },
            { result: 100 },
            { result: -1 },
            { result: -1 },
          ],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(49);
    // Any success will beat an incomplete result
    expect(
      timeNeededToOvertake(
        {
          best: 100,
          projectedAverage: 100,
          attempts: [{ result: 100 }],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(-4);

    overtakeResult = { best: -1, projectedAverage: -1 };

    // Both projected averages and bests incomplete, win on best
    expect(
      timeNeededToOvertake(
        {
          best: -1,
          projectedAverage: -1,
          attempts: [{ result: -1 }],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(-4);
  });

  it("handles incomplete results", () => {
    const overtakeResult = { best: 50, projectedAverage: 50 };
    const format = { numberOfAttempts: 3 };

    expect(
      timeNeededToOvertake(
        {
          best: 50,
          projectedAverage: -1,
          attempts: [{ result: 50 }, { result: -1 }],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(-3);
  });

  it("handles overtake for mean", () => {
    let overtakeResult = { best: 100, projectedAverage: 100 };
    let format = { numberOfAttempts: 3 };

    // Tie average, win on best
    expect(
      timeNeededToOvertake(
        {
          best: 110,
          projectedAverage: 110,
          attempts: [{ result: 110 }],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(90);
    // Tie average, win on best (with rounding buffer)
    expect(
      timeNeededToOvertake(
        {
          best: 110,
          projectedAverage: 110,
          attempts: [{ result: 110 }, { result: 110 }],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(81);

    overtakeResult = { best: 50, projectedAverage: 100 };

    // Win on average, lose on best
    expect(
      timeNeededToOvertake(
        {
          best: 110,
          projectedAverage: 110,
          attempts: [{ result: 110 }],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(88);
    // Win on average, lose on best (with rounding buffer)
    expect(
      timeNeededToOvertake(
        {
          best: 110,
          projectedAverage: 110,
          attempts: [{ result: 110 }, { result: 110 }],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(78);

    overtakeResult = { best: 80, projectedAverage: 100 };

    // Tie on average, win on best (incremented by 1)
    expect(
      timeNeededToOvertake(
        {
          best: 110,
          projectedAverage: 110,
          attempts: [{ result: 110 }, { result: 110 }],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(79);

    format = { numberOfAttempts: 5 };
    overtakeResult = { best: 100, projectedAverage: 100 };

    // Validate 5 attemps with 1 result is treated as a mean
    expect(
      timeNeededToOvertake(
        {
          best: 110,
          projectedAverage: 110,
          attempts: [{ result: 110 }],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(90);
  });

  it("uses the precision on each side of the target mean", () => {
    const format = { numberOfAttempts: 3 };
    const result = {
      best: 60100,
      projectedAverage: 60100,
      attempts: [{ result: 60100 }, { result: 60100 }],
    };

    expect(
      timeNeededToOvertake(result, format, {
        best: 60000,
        projectedAverage: 60000,
      }),
    ).toEqual(59949);
    expect(
      timeNeededToOvertake(result, format, {
        best: 59000,
        projectedAverage: 60000,
      }),
    ).toEqual(59798);
    expect(
      timeNeededToOvertake(result, format, {
        best: 59000,
        projectedAverage: 60100,
      }),
    ).toEqual(59949);
  });

  it("returns a whole-second attempt when the time needed is over 10 minutes", () => {
    const result = {
      best: 59800,
      projectedAverage: 59850,
      attempts: [{ result: 59800 }, { result: 59900 }],
    };
    const target = { best: 59900, projectedAverage: 60000 };
    expect(
      timeNeededToOvertake(result, { numberOfAttempts: 3 }, target),
    ).toEqual(60400);
  });

  it("handles overtake for average", () => {
    let overtakeResult = { best: 50, projectedAverage: 100 };
    const format = { numberOfAttempts: 5 };

    // Tie average, win on best (including worst solve DNF)
    expect(
      timeNeededToOvertake(
        {
          best: 10,
          projectedAverage: 110,
          attempts: [{ result: 10 }, { result: 110 }, { result: -1 }],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(90);
    // Win average, tie on best (including worst solve DNF)
    expect(
      timeNeededToOvertake(
        {
          best: 50,
          projectedAverage: 110,
          attempts: [{ result: 50 }, { result: 110 }, { result: -1 }],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(88);
    // Tie average, win on best (with rounding buffer)
    expect(
      timeNeededToOvertake(
        {
          best: 10,
          projectedAverage: 110,
          attempts: [
            { result: 10 },
            { result: 110 },
            { result: 110 },
            { result: 200 },
          ],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(81);
    // Win average, tie on best (with rounding buffer)
    expect(
      timeNeededToOvertake(
        {
          best: 50,
          projectedAverage: 110,
          attempts: [
            { result: 50 },
            { result: 110 },
            { result: 110 },
            { result: 200 },
          ],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(78);
    // Best possible average is slower than overtake projected average
    expect(
      timeNeededToOvertake(
        {
          best: 110,
          projectedAverage: 110,
          attempts: [{ result: 110 }, { result: 110 }, { result: 110 }],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(-3);
    // Worst possible average is faster than overtake projected average
    expect(
      timeNeededToOvertake(
        {
          best: 90,
          projectedAverage: 90,
          attempts: [{ result: 90 }, { result: 90 }, { result: 90 }],
        },
        format,
        overtakeResult,
      ),
    ).toEqual(-1);
  });
});

describe("sortResultsByColumn", () => {
  const r1 = {
    id: "1",
    ranking: 1,
    attempts: [{ result: 25 }, { result: 30 }, { result: 28 }],
    best: 25,
    average: 2767,
  };
  const r2 = {
    id: "2",
    ranking: 2,
    attempts: [{ result: 22 }, { result: -1 }, { result: 24 }],
    best: 22,
    average: -1,
  };
  const r3 = {
    id: "3",
    ranking: 3,
    attempts: [{ result: 28 }, { result: 24 }, { result: 26 }],
    best: 24,
    average: 2600,
  };

  const results = [r1, r2, r3];

  it("returns unchanged results if sortConfig is null", () => {
    expect(sortResultsByColumn(results, null)).toEqual(results);
  });

  it("sorts by attempt index ascending (best solves first, DNF last)", () => {
    // Attempt index 0: r1=25, r2=22, r3=28 -> r2(22), r1(25), r3(28)
    const sorted = sortResultsByColumn(results, {
      type: "attempt",
      index: 0,
      direction: "asc",
    });
    expect(sorted.map((r) => r.id)).toEqual(["2", "1", "3"]);
  });

  it("sorts by attempt index with DNF placing at bottom for complete solves", () => {
    // Attempt index 1: r1=30, r2=-1 (DNF), r3=24 -> r3(24), r1(30), r2(DNF)
    const sorted = sortResultsByColumn(results, {
      type: "attempt",
      index: 1,
      direction: "asc",
    });
    expect(sorted.map((r) => r.id)).toEqual(["3", "1", "2"]);
  });

  it("sorts by attempt index descending (worst complete solves first, DNF last)", () => {
    // Attempt index 0 desc: r1=25, r2=22, r3=28 -> r3(28), r1(25), r2(22)
    const sorted = sortResultsByColumn(results, {
      type: "attempt",
      index: 0,
      direction: "desc",
    });
    expect(sorted.map((r) => r.id)).toEqual(["3", "1", "2"]);
  });

  it("sorts by stat field ascending", () => {
    // Stat 'best': r1=25, r2=22, r3=24 -> r2(22), r3(24), r1(25)
    const sorted = sortResultsByColumn(results, {
      type: "stat",
      field: "best",
      direction: "asc",
    });
    expect(sorted.map((r) => r.id)).toEqual(["2", "3", "1"]);
  });

  it("sorts by stat field descending", () => {
    // Stat 'average': r1=2767, r2=-1, r3=2600 -> r1(2767), r3(2600), r2(-1)
    const sorted = sortResultsByColumn(results, {
      type: "stat",
      field: "average",
      direction: "desc",
    });
    expect(sorted.map((r) => r.id)).toEqual(["1", "3", "2"]);
  });
});
