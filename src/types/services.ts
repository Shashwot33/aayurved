type PricedService = {
  readonly name: string;
  readonly hook?: string;
  readonly price: string;
};

export type TherapyDetail = PricedService & {
  readonly slug: string;
  readonly catalogName?: string;
  readonly description?: string;
  readonly category: string;
  readonly duration: string;
  readonly image: string;
  readonly imageAlt: string;
  readonly shortDescription: string;
  readonly overview: readonly string[];
  readonly whatItIs: string;
  readonly howItIsDone: readonly string[];
  readonly whyItIsDone: string;
  readonly suitableFor: string;
  readonly whatToExpect: string;
  readonly goodToKnow: string;
  readonly relatedSlugs: readonly string[];
};

export type CatalogTherapyRecord = Pick<TherapyDetail, "slug" | "name" | "price"> &
  Partial<Pick<TherapyDetail, "catalogName" | "description">>;

export type CatalogPackageRecord = Pick<
  TreatmentPackage,
  | "slug"
  | "name"
  | "type"
  | "duration"
  | "price"
  | "homeDescription"
  | "catalogDescription"
  | "summary"
> &
  Partial<Pick<TreatmentPackage, "variant">>;

export type TherapyCatalogEntry = PricedService & {
  readonly id: string;
  readonly slug?: string;
  readonly href?: string;
  readonly image?: string;
};

export type TherapyCategory = {
  readonly id: string;
  readonly title: string;
  readonly services: readonly TherapyCatalogEntry[];
};

export type TreatmentPackage = PricedService & {
  readonly slug: string;
  readonly type: "Package" | "Combination";
  readonly variant?: string;
  readonly duration: string;
  readonly homeDescription: string;
  readonly catalogDescription: string;
  readonly summary: string;
  readonly category: string;
  readonly image: string;
  readonly imageAlt: string;
  readonly shortDescription: string;
  readonly overview: readonly string[];
  readonly whatItIs: string;
  readonly howItIsDone: readonly string[];
  readonly whyItIsDone: string;
  readonly suitableFor: string;
  readonly whatToExpect: string;
  readonly goodToKnow: string;
  readonly relatedSlugs: readonly string[];
};

export type TherapyCardSummary = Pick<TherapyDetail, "slug" | "name" | "category" | "duration" | "image" | "imageAlt" | "shortDescription" | "hook">;
