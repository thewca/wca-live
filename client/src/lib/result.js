import { orderBy } from "./utils";
import {
  truncateOver10Mins,
  compareAttemptResults,
  formatAttemptResult,
  projectedAverage,
  padSkipped,
  toMonotonic,
  isComplete,
  isSkipped,
  DNF_VALUE,
  SKIPPED_VALUE,
  bestPossibleAverage,
  worstPossibleAverage,
} from "./attempt-result";

const NA_VALUE = -3;
const SUCCESS_VALUE = -4;

const english_ordinal_rules = new Intl.PluralRules("en", { type: "ordinal" });
const suffixes = {
  one: "st",
  two: "nd",
  few: "rd",
  other: "th",
};

/**
 * Returns the number with its suffix appended.
 *
 * 1 => 1st
 * 2 => 2nd
 * 3 => 3rd
 * 4 => 4th
 * etc.
 */
function numberWithSuffix(number) {
  const category = english_ordinal_rules.select(number);
  const suffix = suffixes[category];
  return number + suffix;
}

/**
 * Returns a list of objects corresponding to result statistics - best and average.
 * The first statistic is the one that determines the ranking.
 * This is a common logic used in all result tables/dialogs.
 */
export function orderedResultStats(
  eventId,
  format,
  forecastView = false,
  advancementCondition = null,
) {
  const { numberOfAttempts, sortBy } = format;

  if (!shouldComputeAverage(eventId, numberOfAttempts)) {
    return [{ name: "Best", field: "best", recordTagField: "singleRecordTag" }];
  }

  let stats = [
    { name: "Best", field: "best", recordTagField: "singleRecordTag" },
    {
      name: numberOfAttempts === 3 ? "Mean" : "Average",
      field: "average",
      recordTagField: "averageRecordTag",
    },
  ];
  stats = sortBy === "best" ? stats : stats.reverse();

  if (forecastView && eventId != "333fm") {
    stats.push({ name: "For 1st", field: "forFirst" });
    stats.push({
      name:
        "For " +
        (advancementCondition
          ? numberWithSuffix(advancementCondition.level)
          : numberWithSuffix(3)),
      field: "forAdvance",
    });
  }

  if (forecastView && numberOfAttempts === 5) {
    stats.push({ name: "BPA", field: "bestPossibleAverage" });
    stats.push({ name: "WPA", field: "worstPossibleAverage" });
  }

  return stats;
}

/**
 * Checks if an average should be calculated in case of the given event and format.
 */
export function shouldComputeAverage(eventId, numberOfAttempts) {
  if (eventId === "333mbf") return false;
  return [3, 5].includes(numberOfAttempts);
}

/**
 * Return a list of result's attempt results.
 * The list is normalized to have the specified length,
 * optionally filled with empty attempt results.
 */
export function paddedAttemptResults(result, numberOfAttempts) {
  const attemptResults = result.attempts.map((attempt) => attempt.result);
  return padSkipped(attemptResults, numberOfAttempts);
}

/**
 * Checks if forecast view is supported for the given round.
 */
export function forecastViewSupported(round) {
  return (
    // Only relevant for rounds sorted by average
    round.format.sortBy != "best" &&
    // Only relevant for incomplete rounds
    !round.finished &&
    // Only final rounds or rounds with a ranking based
    // advancement condition are supported
    (round.advancementCondition === null ||
      round.advancementCondition.type === "ranking")
  );
}

/**
 * Wrapper for formatAttemptResult. Also handles values
 * NA_VALUE and SUCCESS_VALUE
 */
export function formatAttemptResultForView(attemptResult, eventId) {
  if (attemptResult === NA_VALUE) return "N/A";
  if (attemptResult === SUCCESS_VALUE) return "SUCCESS";
  return formatAttemptResult(attemptResult, eventId);
}

function sum(values) {
  return values.reduce((x, y) => x + y, 0);
}

/**
 * Returns results, optionally adding extra fields.
 *
 * When the forecast view is enabled, adds the following fields:
 *
 *   * `projectedAverage` - average projection based on the current
 *     attempts, if any
 *   * `forFirst` - time needed to overtake 1st place
 *   * `forAdvance` - time needed to advance
 *   * `bestPossibleAverage` - best possible averge of 5 after 4 solves
 *   * `worstPossibleAverage` - worst possible averge of 5 after 4 solves
 *
 */
export function resultsForView(
  results,
  eventId,
  format,
  forecastView,
  advancementCondition,
) {
  if (results.length == 0 || !forecastView) return results;

  let resultsForView = results.map((result) => {
    return {
      ...result,
      projectedAverage: resultProjectedAverage(result, eventId, format),
      forFirst: SKIPPED_VALUE,
      forAdvance: SKIPPED_VALUE,
      bestPossibleAverage: resultBestPossibleAverage(result, format),
      worstPossibleAverage: resultWorstPossibleAverage(result, format),
    };
  });

  // Sort based on projection with tiebreakers on single
  resultsForView = orderBy(resultsForView, [
    (result) => toMonotonic(result.projectedAverage),
    (result) => toMonotonic(result.best),
  ]);

  if (resultsForView[0].attempts.length === 0) {
    return resultsForView;
  }

  // Default to podium (top 3) if no advancement condition
  const advancementRanking = advancementCondition?.level ?? 3;

  resultsForView[0].ranking = 1;
  let prevResult = resultsForView[0];

  for (let i = 0; i < resultsForView.length; i++) {
    let currentResult = resultsForView[i];

    if (currentResult.attempts.length === 0) {
      // From this point forward all results are empty, so we are done
      break;
    }

    if (
      toMonotonic(currentResult.projectedAverage) ===
        toMonotonic(prevResult.projectedAverage) &&
      toMonotonic(currentResult.best) === toMonotonic(prevResult.best)
    ) {
      // Rankings tie
      currentResult.ranking = prevResult.ranking;
    } else {
      currentResult.ranking = i + 1;
    }

    const isClinched =
      currentResult.advancing && !currentResult.advancingQuestionable;

    // A clinched result must still be clinched in the projected ranking,
    // so we keep advancing state as is
    if (!isClinched) {
      if (currentResult.ranking <= advancementRanking) {
        currentResult.advancing = true;
        currentResult.advancingQuestionable = true;
      } else {
        currentResult.advancing = false;
        currentResult.advancingQuestionable = false;
      }
    }

    prevResult = currentResult;
  }

  if (resultsForView.length > 1 && eventId != "333fm") {
    for (let i = 0; i < resultsForView.length; i++) {
      let result = resultsForView[i];
      if (result.attempts.length === 0) {
        // From this point forward all results are empty, so we are done
        break;
      }
      if (isSkipped(result.average)) {
        // For current 1st place, calculate time needed to stay in first,
        // by comparing with second place
        let firstIndex = i == 0 ? 1 : 0;
        result.forFirst = timeNeededToOvertake(
          result,
          format,
          resultsForView[firstIndex],
        );
        // Same as 1st, compare against (i+1)th place for current ith place.
        let advancementIndex =
          i < advancementRanking ? advancementRanking : advancementRanking - 1;
        if (advancementIndex < resultsForView.length) {
          result.forAdvance = timeNeededToOvertake(
            result,
            format,
            resultsForView[advancementIndex],
          );
        }
      }
    }
  }

  return resultsForView;
}

/**
 * Calculates the time required for input result to overatake
 * overtakeResult, based on the input format.
 *
 * Assumes projectedAverage is already computed for both result
 * and overtakeResult
 *
 * Handles incomplete and skipped values for overtakeResult
 */
export function timeNeededToOvertake(result, format, overtakeResult) {
  if (isSkipped(overtakeResult.projectedAverage)) return DNF_VALUE;

  let attemptResults = result.attempts.map((attempt) => attempt.result);
  const resultWorst = attemptResults.slice().sort(compareAttemptResults).pop();
  const betterBest =
    compareAttemptResults(result.best, overtakeResult.best) < 0;

  // Projection will change from a mean to a median after a time is added
  if (attemptResults.length === 2 && format.numberOfAttempts === 5) {
    let worstVsProjected = compareAttemptResults(
      resultWorst,
      overtakeResult.projectedAverage,
    );
    if (worstVsProjected < 0 || (worstVsProjected == 0 && betterBest)) {
      // Worst possible average beats overtake average
      return DNF_VALUE;
    }
    let bestVsProjected = compareAttemptResults(
      result.best,
      overtakeResult.projectedAverage,
    );
    if (bestVsProjected < 0) {
      // Best possible average beats overtake average
      if (isComplete(overtakeResult.projectedAverage)) {
        return truncateOver10Mins(
          overtakeResult.projectedAverage - (betterBest ? 0 : 1),
        );
      }
      return SUCCESS_VALUE;
    }
    if (bestVsProjected == 0) {
      // Best possible average ties overtake average
      return isComplete(overtakeResult.best)
        ? truncateOver10Mins(overtakeResult.best - 1)
        : SUCCESS_VALUE;
    }
    // Best possbile average loses to overtake average
    return NA_VALUE;
  }

  const isMean = format.numberOfAttempts === 3 || result.attempts.length < 2;

  if (!isComplete(overtakeResult.projectedAverage)) {
    if (betterBest) {
      // Already wins on best
      return DNF_VALUE;
    }
    if (!isComplete(result.projectedAverage)) {
      // Both results incomplete. Overtake on best
      return isComplete(overtakeResult.best)
        ? truncateOver10Mins(overtakeResult.best - 1)
        : SUCCESS_VALUE;
    }
    if (!isMean && isComplete(resultWorst)) {
      // Next result will always be complete
      return DNF_VALUE;
    }
    // Any success will beat an incomplete result
    return SUCCESS_VALUE;
  }

  if (!isComplete(result.projectedAverage)) {
    // DNF averages cannot overtake
    return NA_VALUE;
  }

  // At this point, projectedAverage and best are complete for both
  // result and overtakeResult
  const nextCountingSolves = result.attempts.length + (isMean ? 1 : -1);
  // All counting solves are guaranteed to be complete. resultWorst might
  // be incomplete for averages but this is removed.
  let countingSum = sum(attemptResults);
  if (!isMean) {
    countingSum = countingSum - result.best - resultWorst;
  }

  const target = overtakeResult.projectedAverage;
  // At 10:00, the next slower mean is a second away and the next faster mean is .01 away.
  const slowerStep = target >= 60_000 ? 100 : 1;
  const fasterStep = target > 60_000 ? 100 : 1;
  const slowestAttemptBelow = (mean) =>
    Math.ceil(mean * nextCountingSolves) - 1 - countingSum;
  let needed = slowestAttemptBelow(target + slowerStep / 2);
  if (!betterBest) {
    const winOnAverage = slowestAttemptBelow(target - fasterStep / 2);
    const winOnBest = Math.min(needed, overtakeResult.best - 1);
    needed = Math.max(winOnAverage, winOnBest);
  }
  needed = truncateOver10Mins(needed);

  let bestPossibleSolve = isMean ? 1 : result.best;
  let worstPossibleSolve =
    isMean || !isComplete(resultWorst) ? Infinity : resultWorst;
  if (needed < bestPossibleSolve) {
    return NA_VALUE;
  }
  if (needed >= worstPossibleSolve) {
    return DNF_VALUE;
  }
  return needed;
}

function resultProjectedAverage(result, eventId, format) {
  if (!isSkipped(result.average)) {
    return result.average;
  }

  const attemptResults = result.attempts.map((attempt) => attempt.result);
  return projectedAverage(attemptResults, eventId, format);
}

function resultBestPossibleAverage(result, format) {
  if (format.numberOfAttempts === 5 && result.attempts.length === 4) {
    const attemptResults = result.attempts.map((attempt) => attempt.result);
    return bestPossibleAverage(attemptResults);
  } else {
    return SKIPPED_VALUE;
  }
}

function resultWorstPossibleAverage(result, format) {
  if (format.numberOfAttempts === 5 && result.attempts.length === 4) {
    const attemptResults = result.attempts.map((attempt) => attempt.result);
    return worstPossibleAverage(attemptResults);
  } else {
    return SKIPPED_VALUE;
  }
}

/**
 * Re-sorts results by a specific column (attempt or stat).
 *
 * @param {Array} results - Results array
 * @param {object|null} sortConfig - { type: 'attempt'|'stat', index?: number, field?: string, direction: 'asc'|'desc' }
 * @returns {Array} - Re-sorted results array
 */
export function sortResultsByColumn(results, sortConfig) {
  if (!sortConfig) return results;

  const { type, index, field, direction = "asc" } = sortConfig;

  function getValue(result) {
    if (type === "attempt") {
      return result.attempts[index]
        ? result.attempts[index].result
        : SKIPPED_VALUE;
    }
    if (type === "stat") {
      return result[field] ?? SKIPPED_VALUE;
    }
    return SKIPPED_VALUE;
  }

  return results.slice(0).sort((a, b) => {
    const valA = getValue(a);
    const valB = getValue(b);

    const comp = compareAttemptResults(valA, valB);
    if (comp !== 0) {
      if (isComplete(valA) && !isComplete(valB)) return -1;
      if (!isComplete(valA) && isComplete(valB)) return 1;
      return direction === "desc" ? -comp : comp;
    }

    return (a.ranking ?? Infinity) - (b.ranking ?? Infinity);
  });
}
