const express = require("express");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

/**
 * Απλό μοντέλο χρέωσης (μπορούμε να το αλλάξουμε μετά):
 * - Πάγιο: 200 €
 * - 0,20 €/km μέχρι 1.500 km
 * - 0,18 €/km πάνω από 1.500 km
 * - Ελάχιστη χρέωση: 300 € το μήνα
 */
function calculateBillingFromKm(totalKm) {
  const baseFee = 200;
  const minCharge = 300;
  const thresholdKm = 1500;
  const rateNormal = 0.20;
  const rateDiscount = 0.18;

  if (!totalKm || totalKm <= 0) {
    return {
      baseFee: 0,
      variableFee: 0,
      total: 0,
      usedDiscountRate: false,
      minChargeApplied: false,
    };
  }

  let variableFee = 0;
  let usedDiscountRate = false;

  if (totalKm <= thresholdKm) {
    variableFee = totalKm * rateNormal;
  } else {
    variableFee =
      thresholdKm * rateNormal + (totalKm - thresholdKm) * rateDiscount;
    usedDiscountRate = true;
  }

  let total = baseFee + variableFee;
  let minChargeApplied = false;

  if (total < minCharge) {
    total = minCharge;
    minChargeApplied = true;
  }

  return {
    baseFee,
    variableFee: Number(variableFee.toFixed(2)),
    total: Number(total.toFixed(2)),
    usedDiscountRate,
    minChargeApplied,
  };
}

/**
 * GET /api/billing/summary?month=YYYY-MM
 *
 * Επιστρέφει λίστα με:
 * - projectId, name, code
 * - totalKm, totalDurationMin
 * - ποσά χρέωσης (baseFee, variableFee, total)
 */
router.get("/summary", requireAuth, async (req, res) => {
  const prisma = req.prisma;
  const { month } = req.query;

  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    return res
      .status(400)
      .json({ error: "Month must be in format YYYY-MM (π.χ. 2025-12)" });
  }

  // αρχή & τέλος μήνα
  const start = new Date(`${month}-01T00:00:00.000Z`);
  const end = new Date(start);
  end.setMonth(end.getMonth() + 1);

  try {
    // Φέρνουμε όλα τα ενεργά projects
    const projects = await prisma.project.findMany({
      where: { isActive: true },
      orderBy: { id: "asc" },
    });

    if (projects.length === 0) {
      return res.json({
        month,
        currency: "EUR",
        items: [],
        totals: {
          totalKm: 0,
          totalDurationMin: 0,
          totalAmount: 0,
        },
      });
    }

    // Συγκεντρώνουμε usage ανά project με groupBy
    const usageAgg = await prisma.usageLog.groupBy({
      by: ["projectId"],
      where: {
        date: {
          gte: start,
          lt: end,
        },
      },
      _sum: {
        kilometers: true,
        durationMin: true,
      },
    });

    // Φτιάχνουμε map projectId -> sum
    const usageMap = new Map();
    for (const row of usageAgg) {
      usageMap.set(row.projectId, {
        totalKm: row._sum.kilometers || 0,
        totalDurationMin: row._sum.durationMin || 0,
      });
    }

    const items = [];
    let grandTotalKm = 0;
    let grandTotalDuration = 0;
    let grandTotalAmount = 0;

    for (const proj of projects) {
      const usage = usageMap.get(proj.id) || {
        totalKm: 0,
        totalDurationMin: 0,
      };

      const billing = calculateBillingFromKm(usage.totalKm);

      grandTotalKm += usage.totalKm;
      grandTotalDuration += usage.totalDurationMin;
      grandTotalAmount += billing.total;

      items.push({
        projectId: proj.id,
        name: proj.name,
        code: proj.code,
        month,
        totalKm: Number(usage.totalKm.toFixed(2)),
        totalDurationMin: usage.totalDurationMin,
        billing: {
          currency: "EUR",
          baseFee: billing.baseFee,
          variableFee: billing.variableFee,
          total: billing.total,
          usedDiscountRate: billing.usedDiscountRate,
          minChargeApplied: billing.minChargeApplied,
        },
      });
    }

    res.json({
      month,
      currency: "EUR",
      items,
      totals: {
        totalKm: Number(grandTotalKm.toFixed(2)),
        totalDurationMin: grandTotalDuration,
        totalAmount: Number(grandTotalAmount.toFixed(2)),
      },
    });
  } catch (err) {
    console.error("GET /api/billing/summary error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
