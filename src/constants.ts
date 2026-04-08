import { Type, FunctionDeclaration } from "@google/genai";
import L from 'leaflet';

export const get_location: FunctionDeclaration = {
  name: "get_location",
  description: "Dobija trenutnu lokaciju korisnika (geografsku širinu i dužinu) i adresu ako je dostupna.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      force_refresh: {
        type: Type.BOOLEAN,
        description: "Da li treba ponovo zatražiti dozvolu za lokaciju."
      }
    }
  }
};

export const get_fuel_prices: FunctionDeclaration = {
  name: "get_fuel_prices",
  description: "Dobija trenutne cene goriva u Srbiji (Evrodizel, BMB 95, TNG). Gets current fuel prices in Serbia (Eurodiesel, BMB 95, LPG).",
  parameters: {
    type: Type.OBJECT,
    properties: {}
  }
};

export const list_fuel_stations: FunctionDeclaration = {
  name: "list_fuel_stations",
  description: "Dobija listu svih benzinskih pumpi sa cenama po brendu u Srbiji. Gets a list of all fuel stations with prices per brand in Serbia.",
  parameters: {
    type: Type.OBJECT,
    properties: {}
  }
};

export const get_current_time: FunctionDeclaration = {
  name: "get_current_time",
  description: "Dobija trenutno vreme i datum u Srbiji.",
  parameters: {
    type: Type.OBJECT,
    properties: {}
  }
};

export const get_weather: FunctionDeclaration = {
  name: "get_weather",
  description: "Dobija vremensku prognozu za određenu lokaciju (geografsku širinu i dužinu).",
  parameters: {
    type: Type.OBJECT,
    properties: {
      latitude: {
        type: Type.NUMBER,
        description: "Geografska širina lokacije."
      },
      longitude: {
        type: Type.NUMBER,
        description: "Geografska dužina lokacije."
      }
    },
    required: ["latitude", "longitude"]
  }
};

export const search_location: FunctionDeclaration = {
  name: "search_location",
  description: "Pretražuje lokaciju (grad, opština, selo) u Srbiji i dobija koordinate.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: "Ime mesta koje se pretražuje."
      }
    },
    required: ["query"]
  }
};

export const update_field: FunctionDeclaration = {
  name: "update_field",
  description: "Ažurira podatke o postojećoj njivi (ime, kultura, površina, beleške).",
  parameters: {
    type: Type.OBJECT,
    properties: {
      field_id: {
        type: Type.STRING,
        description: "ID njive koja se ažurira."
      },
      name: {
        type: Type.STRING,
        description: "Novo ime njive (opciono)."
      },
      crop: {
        type: Type.STRING,
        description: "Nova kultura/usev (opciono)."
      },
      area: {
        type: Type.NUMBER,
        description: "Nova površina u hektarima (opciono)."
      },
      notes: {
        type: Type.STRING,
        description: "Nove beleške ili podaci o renti (opciono)."
      }
    },
    required: ["field_id"]
  }
};

export const get_fields: FunctionDeclaration = {
  name: "get_fields",
  description: "Dobija listu svih tvojih njiva sa njihovim podacima.",
  parameters: {
    type: Type.OBJECT,
    properties: {}
  }
};

export const delete_field: FunctionDeclaration = {
  name: "delete_field",
  description: "Briše njivu iz tvoje evidencije.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      field_id: {
        type: Type.STRING,
        description: "ID njive koju treba obrisati."
      }
    },
    required: ["field_id"]
  }
};

export const add_field: FunctionDeclaration = {
  name: "add_field",
  description: "Dodaje novu njivu u tvoju evidenciju.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      name: {
        type: Type.STRING,
        description: "Ime njive."
      },
      crop: {
        type: Type.STRING,
        description: "Kultura/usev."
      },
      area: {
        type: Type.NUMBER,
        description: "Površina u hektarima."
      },
      latitude: {
        type: Type.NUMBER,
        description: "Geografska širina."
      },
      longitude: {
        type: Type.NUMBER,
        description: "Geografska dužina."
      },
      notes: {
        type: Type.STRING,
        description: "Beleške ili podaci o renti (opciono)."
      }
    },
    required: ["name", "crop", "area", "latitude", "longitude"]
  }
};

export const control_loop: FunctionDeclaration = {
  name: "control_loop",
  description: "Kontroliše da li agent treba da nastavi sa radom ili da stane.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      continueLoop: {
        type: Type.BOOLEAN,
        description: "Da li nastaviti petlju."
      },
      thought: {
        type: Type.STRING,
        description: "Razmišljanje o tome zašto nastaviti ili stati."
      }
    },
    required: ["continueLoop"]
  }
};

export const add_field_activity: FunctionDeclaration = {
  name: "add_field_activity",
  description: "Dodaje novu aktivnost u dnevnik njive (npr. setva, prskanje, žetva).",
  parameters: {
    type: Type.OBJECT,
    properties: {
      field_id: {
        type: Type.STRING,
        description: "ID njive."
      },
      date: {
        type: Type.STRING,
        description: "Datum aktivnosti u formatu YYYY-MM-DD."
      },
      type: {
        type: Type.STRING,
        description: "Tip aktivnosti (npr. Setva, Prskanje, Žetva, Obrada)."
      },
      description: {
        type: Type.STRING,
        description: "Detaljan opis aktivnosti."
      }
    },
    required: ["field_id", "date", "type", "description"]
  }
};

export const ALL_TOOLS = [
  get_location,
  get_fuel_prices,
  list_fuel_stations,
  get_current_time,
  get_weather,
  search_location,
  update_field,
  get_fields,
  delete_field,
  add_field,
  add_field_activity,
  control_loop
];

export const setupLeafletIcons = () => {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  });
};
