export enum ItemCategory {
  Weapon = 'Weapons',
  Armor = 'Armor',
  Talisman = 'Talismans',
  Goods = 'Goods',
}

export interface Item {
  id: string;
  name: string;
  category: ItemCategory;
}

export interface Boss {
  name: string;
  region: string;
  location: string;
  coordinates: string;
  description: string;
  imageUrl?: string;
}

export interface Language {
  code: string;
  name: string;
}

export interface UIText {
  app: {
    title: string;
    subtitle: string;
  };
  nav: {
    items: string;
    bosses: string;
    download: string;
  };
  search: {
    placeholder: string;
    resultsFound: string;
  };
  filters: {
    all: string;
    [ItemCategory.Weapon]: string;
    [ItemCategory.Armor]: string;
    [ItemCategory.Talisman]: string;
    [ItemCategory.Goods]: string;
  };
  results: {
    noItems: string;
    noItemsDescription: string;
  };
  bossesPage: {
    title: string;
    subtitle: string;
  };
}