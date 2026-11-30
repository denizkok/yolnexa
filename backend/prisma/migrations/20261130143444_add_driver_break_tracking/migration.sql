-- AlterTable
ALTER TABLE "Driver" ADD COLUMN "currentContinuousDrivingMin" INTEGER;

-- AlterTable
ALTER TABLE "Shipment" ADD COLUMN "driverContinuousDrivingMin" INTEGER;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_RiskAnalysis" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shipmentId" TEXT NOT NULL,
    "calculatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "remainingDistanceKm" REAL NOT NULL,
    "averageSpeedKmh" REAL NOT NULL,
    "effectiveSpeedKmh" REAL NOT NULL,
    "trafficCondition" TEXT NOT NULL,
    "weatherCondition" TEXT NOT NULL,
    "vehicleHasBreakdown" BOOLEAN NOT NULL,
    "historicalRouteDelayMin" INTEGER NOT NULL,
    "driverContinuousDrivingMin" INTEGER,
    "mandatoryBreakMinutes" INTEGER NOT NULL DEFAULT 0,
    "requiredBreakCount" INTEGER NOT NULL DEFAULT 0,
    "estimatedTravelMinutes" INTEGER NOT NULL,
    "estimatedArrival" DATETIME NOT NULL,
    "expectedDelayMinutes" INTEGER NOT NULL,
    "riskScore" INTEGER NOT NULL,
    "riskCategory" TEXT NOT NULL,
    "primaryDelayFactor" TEXT NOT NULL,
    "factorBreakdownJson" TEXT NOT NULL,
    "calculationMethod" TEXT NOT NULL DEFAULT 'RG-RISK-1.1',
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "RiskAnalysis_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_RiskAnalysis" ("averageSpeedKmh", "calculatedAt", "calculationMethod", "effectiveSpeedKmh", "estimatedArrival", "estimatedTravelMinutes", "expectedDelayMinutes", "factorBreakdownJson", "historicalRouteDelayMin", "id", "isSimulated", "primaryDelayFactor", "remainingDistanceKm", "riskCategory", "riskScore", "shipmentId", "trafficCondition", "vehicleHasBreakdown", "weatherCondition") SELECT "averageSpeedKmh", "calculatedAt", "calculationMethod", "effectiveSpeedKmh", "estimatedArrival", "estimatedTravelMinutes", "expectedDelayMinutes", "factorBreakdownJson", "historicalRouteDelayMin", "id", "isSimulated", "primaryDelayFactor", "remainingDistanceKm", "riskCategory", "riskScore", "shipmentId", "trafficCondition", "vehicleHasBreakdown", "weatherCondition" FROM "RiskAnalysis";
DROP TABLE "RiskAnalysis";
ALTER TABLE "new_RiskAnalysis" RENAME TO "RiskAnalysis";
CREATE INDEX "RiskAnalysis_shipmentId_calculatedAt_idx" ON "RiskAnalysis"("shipmentId", "calculatedAt");
CREATE INDEX "RiskAnalysis_riskCategory_idx" ON "RiskAnalysis"("riskCategory");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
