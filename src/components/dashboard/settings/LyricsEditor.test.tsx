import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import LyricsEditor from "./LyricsEditor";

vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, getInvitations: vi.fn() };
});

import { getInvitations, type Invitation } from "@/lib/invitations";

const getInvitationsMock = vi.mocked(getInvitations);

beforeEach(() => {
  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  HTMLMediaElement.prototype.pause = vi.fn();
  getInvitationsMock.mockReset();
  getInvitationsMock.mockResolvedValue([]);
});

describe("<LyricsEditor />", () => {
  it("adds a new line with the drafted time, pt and en text", () => {
    const onChange = vi.fn();
    render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={[]} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText("Tempo da nova linha"), { target: { value: "0:05" } });
    fireEvent.change(screen.getByPlaceholderText("Nova linha em Português"), { target: { value: "Olá" } });
    fireEvent.change(screen.getByPlaceholderText("New line in English"), { target: { value: "Hello" } });
    fireEvent.click(screen.getByLabelText("Adicionar linha"));

    expect(onChange).toHaveBeenCalledWith([{ time: 5, pt: "Olá", en: "Hello" }]);
  });

  it("does not add an empty line", () => {
    const onChange = vi.fn();
    render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={[]} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText("Adicionar linha"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps lines sorted by time when a new one is inserted earlier", () => {
    const onChange = vi.fn();
    const lyrics = [{ time: 10, pt: "Segunda", en: "Second" }];
    render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);

    fireEvent.change(screen.getByPlaceholderText("Nova linha em Português"), { target: { value: "Primeira" } });
    fireEvent.click(screen.getByLabelText("Adicionar linha"));

    expect(onChange).toHaveBeenCalledWith([
      { time: 0, pt: "Primeira", en: "" },
      { time: 10, pt: "Segunda", en: "Second" },
    ]);
  });

  it("removes a line", () => {
    const onChange = vi.fn();
    const lyrics = [{ time: 0, pt: "Olá", en: "Hello" }, { time: 5, pt: "Mundo", en: "World" }];
    render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);

    fireEvent.click(screen.getAllByLabelText("Remover linha")[0]);
    expect(onChange).toHaveBeenCalledWith([{ time: 5, pt: "Mundo", en: "World" }]);
  });

  it("edits an existing line's text", () => {
    const onChange = vi.fn();
    const lyrics = [{ time: 0, pt: "Olá", en: "Hello" }];
    render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);

    fireEvent.change(screen.getByDisplayValue("Olá"), { target: { value: "Oi" } });
    expect(onChange).toHaveBeenCalledWith([{ time: 0, pt: "Oi", en: "Hello" }]);
  });

  it("captures the audio's current playback time into the draft", () => {
    const onChange = vi.fn();
    render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={[]} onChange={onChange} />);
    const audio = document.querySelector("audio")!;
    Object.defineProperty(audio, "currentTime", { value: 12.3, configurable: true });

    fireEvent.click(screen.getByText("Marcar tempo"));
    expect(screen.getByLabelText("Tempo da nova linha")).toHaveValue("0:12");
  });

  it("does not render the music preview when there is no music configured", () => {
    render(<LyricsEditor invitationId="inv1" musicUrl={undefined} lyrics={[]} onChange={vi.fn()} />);
    expect(document.querySelector("audio")).not.toBeInTheDocument();
  });

  it("re-syncs an existing line to the audio's current playback time", () => {
    const onChange = vi.fn();
    const lyrics = [{ time: 0, pt: "Olá", en: "Hello" }, { time: 5, pt: "Mundo", en: "World" }];
    render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);
    const audio = document.querySelector("audio")!;
    Object.defineProperty(audio, "currentTime", { value: 2.6, configurable: true });

    fireEvent.click(screen.getAllByLabelText("Marcar tempo nesta linha")[0]);
    expect(onChange).toHaveBeenCalledWith([
      { time: 2.6, pt: "Olá", en: "Hello" },
      { time: 5, pt: "Mundo", en: "World" },
    ]);
  });

  it("re-sorts when a captured time jumps past the next line", () => {
    const onChange = vi.fn();
    const lyrics = [{ time: 0, pt: "Olá", en: "Hello" }, { time: 5, pt: "Mundo", en: "World" }];
    render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);
    const audio = document.querySelector("audio")!;
    Object.defineProperty(audio, "currentTime", { value: 9, configurable: true });

    fireEvent.click(screen.getAllByLabelText("Marcar tempo nesta linha")[0]);
    expect(onChange).toHaveBeenCalledWith([
      { time: 5, pt: "Mundo", en: "World" },
      { time: 9, pt: "Olá", en: "Hello" },
    ]);
  });

  it("inserts a blank line at the midpoint when using the gap between two lines", () => {
    const onChange = vi.fn();
    const lyrics = [{ time: 0, pt: "Primeira", en: "First" }, { time: 10, pt: "Terceira", en: "Third" }];
    render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);

    // Gaps render in order: before the first line, between the two, after the last.
    fireEvent.click(screen.getAllByLabelText("Inserir linha aqui")[1]);
    expect(onChange).toHaveBeenCalledWith([
      { time: 0, pt: "Primeira", en: "First" },
      { time: 5, pt: "", en: "" },
      { time: 10, pt: "Terceira", en: "Third" },
    ]);
  });

  it("inserts a blank line before the first line via the leading gap", () => {
    const onChange = vi.fn();
    const lyrics = [{ time: 10, pt: "Primeira", en: "First" }];
    render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);

    fireEvent.click(screen.getAllByLabelText("Inserir linha aqui")[0]);
    expect(onChange).toHaveBeenCalledWith([
      { time: 5, pt: "", en: "" },
      { time: 10, pt: "Primeira", en: "First" },
    ]);
  });

  describe("editing an existing line's time", () => {
    it("does not commit or reorder while typing, only on blur", () => {
      const onChange = vi.fn();
      const lyrics = [{ time: 0, pt: "Olá", en: "Hello" }, { time: 5, pt: "Mundo", en: "World" }];
      render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);

      const timeInput = screen.getAllByLabelText("Tempo")[0];
      fireEvent.focus(timeInput);
      fireEvent.change(timeInput, { target: { value: "0:0" } });
      expect(onChange).not.toHaveBeenCalled();
      expect(timeInput).toHaveValue("0:0");

      fireEvent.change(timeInput, { target: { value: "0:09" } });
      fireEvent.blur(timeInput);

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith([
        { time: 5, pt: "Mundo", en: "World" },
        { time: 9, pt: "Olá", en: "Hello" },
      ]);
    });

    it("commits on Enter by blurring the field", () => {
      const onChange = vi.fn();
      const lyrics = [{ time: 0, pt: "Olá", en: "Hello" }];
      render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);

      const timeInput = screen.getByLabelText("Tempo");
      (timeInput as HTMLInputElement).focus();
      fireEvent.change(timeInput, { target: { value: "0:03" } });
      fireEvent.keyDown(timeInput, { key: "Enter" });

      expect(onChange).toHaveBeenCalledWith([{ time: 3, pt: "Olá", en: "Hello" }]);
    });
  });

  describe("pasting lyrics with timestamps", () => {
    it("imports lines in \"mm:ss - texto\" form, appended and sorted by time", () => {
      const onChange = vi.fn();
      const lyrics = [{ time: 20, pt: "Existente", en: "Existing" }];
      render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);

      fireEvent.click(screen.getByText("Colar letra"));
      fireEvent.change(screen.getByLabelText("Letra colada"), {
        target: { value: "00:00 - Primeira linha\n00:15 - Segunda linha\n\n1:05 - Terceira linha" },
      });
      fireEvent.click(screen.getByText("Importar"));

      expect(onChange).toHaveBeenCalledWith([
        { time: 0, pt: "Primeira linha", en: "" },
        { time: 15, pt: "Segunda linha", en: "" },
        { time: 20, pt: "Existente", en: "Existing" },
        { time: 65, pt: "Terceira linha", en: "" },
      ]);
    });

    it("also accepts bracketed \"[mm:ss] texto\" lines", () => {
      const onChange = vi.fn();
      render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={[]} onChange={onChange} />);

      fireEvent.click(screen.getByText("Colar letra"));
      fireEvent.change(screen.getByLabelText("Letra colada"), {
        target: { value: "[00:10] Uma linha" },
      });
      fireEvent.click(screen.getByText("Importar"));

      expect(onChange).toHaveBeenCalledWith([{ time: 10, pt: "Uma linha", en: "" }]);
    });

    it("skips unparseable lines instead of failing the whole paste", () => {
      const onChange = vi.fn();
      render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={[]} onChange={onChange} />);

      fireEvent.click(screen.getByText("Colar letra"));
      fireEvent.change(screen.getByLabelText("Letra colada"), {
        target: { value: "Título da música\n00:00 - Linha válida" },
      });
      fireEvent.click(screen.getByText("Importar"));

      expect(onChange).toHaveBeenCalledWith([{ time: 0, pt: "Linha válida", en: "" }]);
    });

    it("disables the import button when nothing recognizable was pasted", () => {
      render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={[]} onChange={vi.fn()} />);

      fireEvent.click(screen.getByText("Colar letra"));
      expect(screen.getByText("Importar")).toBeDisabled();

      fireEvent.change(screen.getByLabelText("Letra colada"), {
        target: { value: "sem timestamp aqui" },
      });
      expect(screen.getByText("Importar")).toBeDisabled();
    });

    it("clears the textarea and closes the panel after importing", () => {
      const onChange = vi.fn();
      render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={[]} onChange={onChange} />);

      fireEvent.click(screen.getByText("Colar letra"));
      fireEvent.change(screen.getByLabelText("Letra colada"), {
        target: { value: "00:00 - Linha" },
      });
      fireEvent.click(screen.getByText("Importar"));

      expect(screen.queryByLabelText("Letra colada")).not.toBeInTheDocument();
    });
  });

  describe("copying lyrics from another invitation", () => {
    function makeInvitation(overrides: Partial<Invitation> & { id: string; title: string }): Invitation {
      return {
        brideName: "Ana",
        groomName: "João",
        status: "DRAFT",
        createdAt: new Date().toISOString(),
        showCountdown: true,
        showVideo: false,
        showGuestbook: true,
        galleryImages: [],
        showStory: true,
        showProgram: true,
        programItems: [],
        lyrics: [],
        showSeating: false,
        showRegistry: false,
        registryItems: [],
        registryAccounts: [],
        countdownRecipientPhones: [],
        ...overrides,
      };
    }

    it("lists other invitations that have saved lyrics, excluding this one and lyric-less ones", async () => {
      getInvitationsMock.mockResolvedValue([
        makeInvitation({ id: "inv1", title: "This one", lyrics: [{ time: 0, pt: "x", en: "y" }] }),
        makeInvitation({ id: "inv2", title: "Sábado", lyrics: [{ time: 0, pt: "Olá", en: "Hello" }] }),
        makeInvitation({ id: "inv3", title: "Sem letra", lyrics: [] }),
      ]);
      render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={[]} onChange={vi.fn()} />);

      fireEvent.click(screen.getByText("Copiar de outro convite"));

      expect(await screen.findByText("Sábado")).toBeInTheDocument();
      expect(screen.queryByText("This one")).not.toBeInTheDocument();
      expect(screen.queryByText("Sem letra")).not.toBeInTheDocument();
    });

    it("copies immediately when there are no existing lyrics to overwrite", async () => {
      const sourceLyrics = [{ time: 0, pt: "Olá", en: "Hello" }];
      getInvitationsMock.mockResolvedValue([makeInvitation({ id: "inv2", title: "Sábado", lyrics: sourceLyrics })]);
      const onChange = vi.fn();
      render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={[]} onChange={onChange} />);

      fireEvent.click(screen.getByText("Copiar de outro convite"));
      fireEvent.click(await screen.findByText("Sábado"));

      expect(onChange).toHaveBeenCalledWith(sourceLyrics);
    });

    it("asks for confirmation before overwriting existing lyrics, and only copies on confirm", async () => {
      const sourceLyrics = [{ time: 0, pt: "Olá", en: "Hello" }];
      getInvitationsMock.mockResolvedValue([makeInvitation({ id: "inv2", title: "Sábado", lyrics: sourceLyrics })]);
      const onChange = vi.fn();
      const existingLyrics = [{ time: 0, pt: "Já tenho", en: "Already have" }];
      render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={existingLyrics} onChange={onChange} />);

      fireEvent.click(screen.getByText("Copiar de outro convite"));
      fireEvent.click(await screen.findByText("Sábado"));

      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByText(/Substituir a letra atual/)).toBeInTheDocument();

      fireEvent.click(screen.getByText("Cancelar"));
      expect(onChange).not.toHaveBeenCalled();

      fireEvent.click(screen.getByText("Copiar de outro convite"));
      fireEvent.click(await screen.findByText("Sábado"));
      fireEvent.click(screen.getByText("Substituir"));

      expect(onChange).toHaveBeenCalledWith(sourceLyrics);
    });

    it("shows a message when no other invitation has lyrics", async () => {
      getInvitationsMock.mockResolvedValue([]);
      render(<LyricsEditor invitationId="inv1" musicUrl="https://example.com/song.mp3" lyrics={[]} onChange={vi.fn()} />);

      fireEvent.click(screen.getByText("Copiar de outro convite"));
      await waitFor(() => expect(getInvitationsMock).toHaveBeenCalled());

      expect(await screen.findByText("Nenhum outro convite tem letra guardada.")).toBeInTheDocument();
    });
  });
});
