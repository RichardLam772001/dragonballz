// Display names for roster keys, e.g. "cell_saga_ssj2_teen_gohan" -> "SSJ2 Teen Gohan"

const SPECIAL_NAMES: Record<string, string> = {
    base_goku: "Goku",
    frieza_1: "Frieza",
    frieza_2: "Frieza, 2nd form",
    frieza_3: "Frieza, 3rd form",
    frieza_4: "Final form Frieza",
    frieza_5: "Full power Frieza",
    ginyu_goku: "Ginyu in Goku's body",
    transformed_zarbon: "Monster Zarbon",
    piccolo_with_weights: "Weighted Piccolo",
    piccolo_without_weights: "Piccolo",
    dr_gero: "Dr. Gero",
    cell_jr: "Cell Jr.",
};

const WORDS: Record<string, string> = {
    ssj: "SSJ",
    ssj2: "SSJ2",
    ssj3: "SSJ3",
    assj: "ASSJ",
    ussj: "USSJ",
    fpssj: "FPSSJ",
};

export const fighterName = (key: string) => {
    const base = key.replace(/^[a-z]+_saga_/, "");
    if (SPECIAL_NAMES[base]) {
        return SPECIAL_NAMES[base];
    }
    const kaioken = base.match(/^kaioken_(\d+)_(.*)$/);
    if (kaioken) {
        return `Kaioken x${kaioken[1]} ${fighterName(kaioken[2])}`;
    }
    return base
        .split("_")
        .map(word => WORDS[word] ?? word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
};
