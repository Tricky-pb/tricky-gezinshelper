import { describe, expect, it } from "vitest";
import { isOpenbaarAdres, leesLink } from "./link";
import { leesRecept, minutenVan } from "./recept";

const URL_ = "https://www.voorbeeld.be/recepten/zalm";
const pagina = (json: unknown) => `<html><head><script type="application/ld+json">${typeof json === "string" ? json : JSON.stringify(json)}</script></head><body></body></html>`;

describe("leesRecept", () => {
  it("leest JSON-LD in @graph, met HowToSection, HTML-tekens en een relatieve foto", () => {
    const r = leesRecept(
      pagina({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "WebPage", name: "Zalm" },
          {
            "@type": ["Recipe", "NewsArticle"],
            name: "Zalm met cr&egrave;me &amp; prei",
            totalTime: "PT1H5M",
            image: [{ "@type": "ImageObject", url: "/img/zalm.jpg" }],
            recipeIngredient: ["4  zalmfilets", "<b>2</b> stronken prei", ""],
            recipeInstructions: [
              { "@type": "HowToSection", name: "Saus:", itemListElement: [{ "@type": "HowToStep", text: "Smelt de boter." }, { "@type": "HowToStep", text: "Voeg room toe." }] },
              { "@type": "HowToStep", name: "Bak de zalm." },
            ],
          },
        ],
      }),
      URL_,
    );
    expect(r).toEqual({
      naam: "Zalm met crème & prei",
      minuten: 65,
      ingredienten: ["4 zalmfilets", "2 stronken prei"],
      stappen: ["Saus: Smelt de boter.", "Voeg room toe.", "Bak de zalm."],
      foto: "https://www.voorbeeld.be/img/zalm.jpg",
      bron: "voorbeeld.be",
    });
  });

  it("splitst stappen in één HTML-tekst en telt voorbereiding en kooktijd op", () => {
    const r = leesRecept(pagina([{ "@type": "http://schema.org/Recipe", name: "Soep", prepTime: "PT10M", cookTime: "PT20M", image: "https://cdn.be/s.jpg", recipeInstructions: "<ol><li>Snij de ui</li><li>Kook<br>Mix</li></ol>" }]), URL_);
    expect(r).toMatchObject({ minuten: 30, stappen: ["Snij de ui", "Kook", "Mix"], ingredienten: [], foto: "https://cdn.be/s.jpg" });
  });

  it("slaat kapotte JSON over en verdraagt regeleinden in een tekst", () => {
    const html = pagina("{kapot") + pagina('{"@type":"Recipe","name":"Wok","recipeIngredient":["rijst\nbasmati"]}');
    expect(leesRecept(html, URL_)).toMatchObject({ naam: "Wok", ingredienten: ["rijst basmati"], minuten: null, foto: null });
  });

  it("leest microdata, zonder de naam van de auteur", () => {
    const html = `<div itemscope itemtype="https://schema.org/Recipe">
      <span itemprop="author" itemscope itemtype="https://schema.org/Person"><b itemprop="name">Jan</b></span>
      <h1 itemprop="name">Stoofvlees</h1><time itemprop="totalTime" datetime="PT3H">3 uur</time>
      <img itemprop="image" src="/s.jpg"><li itemprop="recipeIngredient">1 kg rundsvlees</li><li itemprop="recipeIngredient">2 uien</li>
      <div itemprop="recipeInstructions"><p>Bak het vlees.</p><p>Laat stoven.</p></div></div>`;
    expect(leesRecept(html, URL_)).toEqual({
      naam: "Stoofvlees", minuten: 180, ingredienten: ["1 kg rundsvlees", "2 uien"], stappen: ["Bak het vlees.", "Laat stoven."],
      foto: "https://www.voorbeeld.be/s.jpg", bron: "voorbeeld.be",
    });
  });

  it("geeft niets terug zonder recept of zonder inhoud", () => {
    expect(leesRecept("<html><body><h1>Nieuws</h1></body></html>", URL_)).toBeNull();
    expect(leesRecept(pagina({ "@type": "Recipe", name: "Leeg" }), URL_)).toBeNull();
    expect(leesRecept(pagina({ "@type": "Recipe", name: "X", recipeIngredient: ["a"], image: "javascript:alert(1)" }), URL_)?.foto).toBeNull();
  });

  it("begrijpt tijden", () => {
    expect(["PT45M", "P0DT1H30M", "PT0M", "45 min", "P", null].map(minutenVan)).toEqual([45, 90, null, null, null, null]);
  });
});

describe("links en adressen", () => {
  it("vindt de link in gedeelde tekst en weigert de rest", () => {
    expect(leesLink("Kijk: https://www.colruyt.be/nl/lekker-koken/x?a=1 lekker!")?.href).toBe("https://www.colruyt.be/nl/lekker-koken/x?a=1");
    expect(leesLink("colruyt.be/nl/x")?.href).toBe("https://colruyt.be/nl/x");
    for (const fout of ["", "spaghetti", "ftp://x.be", "file:///etc/passwd", "http://u:p@x.be/", "http://x.be:8080/"]) expect(leesLink(fout)).toBeNull();
  });

  it("laat alleen openbare adressen toe", () => {
    expect(["8.8.8.8", "93.184.216.34", "2a00:1450:400e::1"].every(isOpenbaarAdres)).toBe(true);
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "::ffff:127.0.0.1", "fd00::1", "fe80::1", "64:ff9b::7f00:1", "2002:7f00:1::", "localhost"])
      expect(isOpenbaarAdres(ip), ip).toBe(false);
  });
});
