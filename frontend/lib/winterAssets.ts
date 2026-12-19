export const WINTER_ASSETS = {
  story: {
    winterClouds: "/winter/story/winter-clouds.png",
    fallingSnowParticles: "/winter/story/falling-snow-particles.png",
    pineForestDense: "/winter/story/pine-forest-dense.png",
    pineTreeCluster: "/winter/story/pine-tree-cluster.png",
    pineTreeSingle: "/winter/story/pine-tree-single.png",
    pineTreeAlternate: "/winter/story/pine-tree-alternate.png",
    snowyPineTree: "/winter/story/snowy-pine-tree.png",
    snowyCabinMain: "/winter/story/snowy-cabin-main.png",
    snowyCabinSmall: "/winter/story/snowy-cabin-small.png",
    snowyCabinDetail: "/winter/story/snowy-cabin-detail.png",
    woodenSignpost: "/winter/story/wooden-signpost.png",
    woodenSnowBridge: "/winter/story/wooden-snow-bridge.png",
    snowCoveredRocks: "/winter/story/snow-covered-rocks.png",
    snowyGroundMist: "/winter/story/snowy-ground-mist.png",
    snowflakes: "/winter/story/snowflakes.png",
    magicalGlowingStars: "/winter/story/magical-glowing-stars.png",
    blueIceCrystals: "/winter/story/blue-ice-crystals.png",
    documentIllustration: "/winter/story/document-illustration.png",
    documentListIllustration: "/winter/story/document-list-illustration.png",
    codeEditorIllustration: "/winter/story/code-editor-illustration.png",
    browserDashboardIllustration: "/winter/story/browser-dashboard-illustration.png",
    contentConversionIllustration: "/winter/story/content-conversion-illustration.png",
    workflowDiagramIllustration: "/winter/story/workflow-diagram-illustration.png",
    stackedDocumentsIllustration: "/winter/story/stacked-documents-illustration.png",
    santaFlybyGif: "/winter/story/santa_reindeer_flying.gif",
    warmHolidayLaughMp3: "/winter/story/Warm%20Holiday%20Laugh.mp3",
  },
  footer: {
    snowyFieldsWebp: "/winter/footer/snowy-fields.webp",
    snowyFieldsPng: "/winter/footer/snowy-fields.png",
  },
} as const;

export type WinterStoryAssetKey = keyof typeof WINTER_ASSETS.story;

