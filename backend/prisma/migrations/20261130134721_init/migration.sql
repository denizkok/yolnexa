-- CreateTable
CREATE TABLE "Vehicle" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "plateNumber" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "vehicleType" TEXT NOT NULL DEFAULT 'TIR',
    "capacityTons" REAL NOT NULL DEFAULT 24,
    "condition" TEXT NOT NULL DEFAULT 'NORMAL',
    "hasBreakdown" BOOLEAN NOT NULL DEFAULT false,
    "breakdownDetails" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Driver" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeCode" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "licenseClass" TEXT NOT NULL DEFAULT 'CE',
    "experienceYears" INTEGER NOT NULL DEFAULT 5,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Shipment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shipmentCode" TEXT NOT NULL,
    "originCity" TEXT NOT NULL,
    "originLat" REAL NOT NULL,
    "originLng" REAL NOT NULL,
    "destinationCity" TEXT NOT NULL,
    "destinationLat" REAL NOT NULL,
    "destinationLng" REAL NOT NULL,
    "currentLocation" TEXT NOT NULL,
    "currentLat" REAL NOT NULL,
    "currentLng" REAL NOT NULL,
    "plannedDeparture" DATETIME NOT NULL,
    "plannedDelivery" DATETIME NOT NULL,
    "estimatedArrival" DATETIME NOT NULL,
    "remainingDistanceKm" REAL NOT NULL,
    "averageSpeedKmh" REAL NOT NULL,
    "trafficCondition" TEXT NOT NULL DEFAULT 'LOW',
    "weatherCondition" TEXT NOT NULL DEFAULT 'CLEAR',
    "historicalRouteDelayMin" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'IN_TRANSIT',
    "expectedDelayMinutes" INTEGER NOT NULL DEFAULT 0,
    "riskScore" INTEGER NOT NULL DEFAULT 0,
    "riskLevel" TEXT NOT NULL DEFAULT 'LOW',
    "primaryDelayFactor" TEXT NOT NULL DEFAULT 'NONE',
    "cargoDescription" TEXT,
    "customerName" TEXT,
    "notes" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "vehicleId" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Shipment_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Shipment_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RiskAnalysis" (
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
    "estimatedTravelMinutes" INTEGER NOT NULL,
    "estimatedArrival" DATETIME NOT NULL,
    "expectedDelayMinutes" INTEGER NOT NULL,
    "riskScore" INTEGER NOT NULL,
    "riskCategory" TEXT NOT NULL,
    "primaryDelayFactor" TEXT NOT NULL,
    "factorBreakdownJson" TEXT NOT NULL,
    "calculationMethod" TEXT NOT NULL DEFAULT 'DETERMINISTIC_V1',
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "RiskAnalysis_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OperationalAlert" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shipmentId" TEXT NOT NULL,
    "alertType" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "isReviewed" BOOLEAN NOT NULL DEFAULT false,
    "reviewedAt" DATETIME,
    "reviewedBy" TEXT,
    "reviewNote" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OperationalAlert_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AIRecommendation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shipmentId" TEXT NOT NULL,
    "riskAnalysisId" TEXT,
    "riskExplanation" TEXT NOT NULL,
    "recommendedAction" TEXT NOT NULL,
    "actionCategory" TEXT NOT NULL DEFAULT 'OPERATIONS_REVIEW',
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "requiresHumanApproval" BOOLEAN NOT NULL DEFAULT true,
    "approvalStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "operatorNote" TEXT,
    "reviewedAt" DATETIME,
    "source" TEXT NOT NULL DEFAULT 'N8N_GEMINI',
    "modelName" TEXT,
    "workflowExecutionId" TEXT,
    "rawSummaryJson" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AIRecommendation_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AIRecommendation_riskAnalysisId_fkey" FOREIGN KEY ("riskAnalysisId") REFERENCES "RiskAnalysis" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RiskConfig" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
    "lowRiskMax" INTEGER NOT NULL DEFAULT 29,
    "mediumRiskMax" INTEGER NOT NULL DEFAULT 59,
    "weightDelay" REAL NOT NULL DEFAULT 0.35,
    "weightTraffic" REAL NOT NULL DEFAULT 0.20,
    "weightWeather" REAL NOT NULL DEFAULT 0.18,
    "weightBreakdown" REAL NOT NULL DEFAULT 0.17,
    "weightHistorical" REAL NOT NULL DEFAULT 0.10,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_plateNumber_key" ON "Vehicle"("plateNumber");

-- CreateIndex
CREATE INDEX "Vehicle_hasBreakdown_idx" ON "Vehicle"("hasBreakdown");

-- CreateIndex
CREATE INDEX "Vehicle_isSimulated_idx" ON "Vehicle"("isSimulated");

-- CreateIndex
CREATE UNIQUE INDEX "Driver_employeeCode_key" ON "Driver"("employeeCode");

-- CreateIndex
CREATE INDEX "Driver_isSimulated_idx" ON "Driver"("isSimulated");

-- CreateIndex
CREATE UNIQUE INDEX "Shipment_shipmentCode_key" ON "Shipment"("shipmentCode");

-- CreateIndex
CREATE INDEX "Shipment_status_idx" ON "Shipment"("status");

-- CreateIndex
CREATE INDEX "Shipment_riskLevel_idx" ON "Shipment"("riskLevel");

-- CreateIndex
CREATE INDEX "Shipment_plannedDelivery_idx" ON "Shipment"("plannedDelivery");

-- CreateIndex
CREATE INDEX "Shipment_isSimulated_idx" ON "Shipment"("isSimulated");

-- CreateIndex
CREATE INDEX "Shipment_vehicleId_idx" ON "Shipment"("vehicleId");

-- CreateIndex
CREATE INDEX "Shipment_driverId_idx" ON "Shipment"("driverId");

-- CreateIndex
CREATE INDEX "RiskAnalysis_shipmentId_calculatedAt_idx" ON "RiskAnalysis"("shipmentId", "calculatedAt");

-- CreateIndex
CREATE INDEX "RiskAnalysis_riskCategory_idx" ON "RiskAnalysis"("riskCategory");

-- CreateIndex
CREATE INDEX "OperationalAlert_shipmentId_alertType_isReviewed_idx" ON "OperationalAlert"("shipmentId", "alertType", "isReviewed");

-- CreateIndex
CREATE INDEX "OperationalAlert_isReviewed_createdAt_idx" ON "OperationalAlert"("isReviewed", "createdAt");

-- CreateIndex
CREATE INDEX "OperationalAlert_severity_idx" ON "OperationalAlert"("severity");

-- CreateIndex
CREATE INDEX "AIRecommendation_shipmentId_createdAt_idx" ON "AIRecommendation"("shipmentId", "createdAt");

-- CreateIndex
CREATE INDEX "AIRecommendation_approvalStatus_idx" ON "AIRecommendation"("approvalStatus");

-- CreateIndex
CREATE INDEX "AIRecommendation_source_idx" ON "AIRecommendation"("source");
