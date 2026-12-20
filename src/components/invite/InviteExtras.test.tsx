import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ProgramSection from "./ProgramSection";
import CalendarDate from "./CalendarDate";
import VerseLine from "./VerseLine";
import CoupleNote from "./CoupleNote";
import ClosingPhoto from "./ClosingPhoto";
import { type Invitation } from "@/lib/invitations";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";

const c = { primary: "#8C7240", secondary: "#8FA27F", bg: "#FDFBF5", card: "#FFFFFF", text: "#3F3A26", muted: "#7D7660" };
const f = { heading: "Playfair Display", body: "Outfit" };
const items = [
  { id: "1", time: "09:00", title: "Cerimónia Civil", location: "Conservatória", directions: "perto do mercado" },
  { id: "2", time: "15:00", title: "Copo d'Água", location: "Salão" },
];
const inv = (extra: Partial<Invitation>): Invitation => ({ ...DEMO_INVITATIONS.demo, showProgram: true, programItems: items, ...extra });

describe("<ProgramSection /> styles", () => {
  it("keeps the list by default, with the directions under the title", () => {
    render(<ProgramSection inv={inv({})} c={c} f={f} renderScrollButton={() => null} />);
    expect(screen.queryByTestId("program-timeline")).not.toBeInTheDocument();
    expect(screen.getByText("(perto do mercado)")).toBeInTheDocument();
  });

  it("draws the timeline when chosen, one step per moment, with how to get there", () => {
    render(<ProgramSection inv={inv({ programStyle: "timeline" })} c={c} f={f} renderScrollButton={() => null} />);
    const timeline = screen.getByTestId("program-timeline");
    expect(timeline.querySelectorAll("li")).toHaveLength(2);
    expect(screen.getByText(/perto do mercado/).textContent).toBe("Como chegar: perto do mercado");
    expect(screen.getAllByRole("link", { name: "Ver no mapa" })).toHaveLength(2);
  });
});

describe("<CalendarDate />", () => {
  it("shows the month with the wedding day marked", () => {
    render(<CalendarDate date="2027-10-09T12:00:00" c={c} f={f} />);
    expect(screen.getByRole("table", { name: "Outubro de 2027" })).toBeInTheDocument();
    expect(document.querySelector('[aria-current="date"]')).toHaveTextContent("9");
  });
});

describe("<VerseLine /> and <CoupleNote />", () => {
  it("show nothing when left blank", () => {
    const { container } = render(<><VerseLine text="  " c={c} f={f} /><CoupleNote note="" signature="Tomás & Helena" c={c} /></>);
    expect(container).toBeEmptyDOMElement();
  });

  it("show the verse with its reference, and the note signed by the couple", () => {
    render(<><VerseLine text="Tudo crê" reference="1 Cor 13:7" c={c} f={f} /><CoupleNote note="Até já!" signature="Tomás & Helena" c={c} /></>);
    expect(screen.getByTestId("verse-line")).toHaveTextContent("“Tudo crê”1 Cor 13:7");
    expect(screen.getByText("Até já!")).toBeInTheDocument();
    expect(screen.getByText("Tomás & Helena")).toBeInTheDocument();
  });
});

describe("<ClosingPhoto />", () => {
  it("shows nothing without a photo or text", () => {
    const { container } = render(<ClosingPhoto image={null} text="   " arch c={c} f={f} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the photo and each line of the text, the first in its own style", () => {
    render(<ClosingPhoto image="https://example.com/familia.jpg" focus="50% 20%" text={"Deus ouviu o nosso clamor.\nAnniyah, o nosso presente precioso."} signature=" Com amor, Família Matlombe " arch c={c} f={f} />);
    const img = document.querySelector("#closing-photo img") as HTMLImageElement;
    expect(img.style.objectPosition).toBe("50% 20%");
    expect(screen.getByText("Deus ouviu o nosso clamor.").style.fontStyle).toBe("italic");
    expect(screen.getByText("Anniyah, o nosso presente precioso.").style.fontStyle).toBe("normal");
    expect(screen.getByText("Com amor, Família Matlombe").style.fontFamily).toContain("Great Vibes");
  });
});
