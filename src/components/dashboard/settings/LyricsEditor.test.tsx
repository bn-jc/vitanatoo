import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import LyricsEditor from "./LyricsEditor";

beforeEach(() => {
  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  HTMLMediaElement.prototype.pause = vi.fn();
});

describe("<LyricsEditor />", () => {
  it("adds a new line with the drafted time, pt and en text", () => {
    const onChange = vi.fn();
    render(<LyricsEditor musicUrl="https://example.com/song.mp3" lyrics={[]} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText("Tempo da nova linha"), { target: { value: "0:05" } });
    fireEvent.change(screen.getByPlaceholderText("Nova linha em Português"), { target: { value: "Olá" } });
    fireEvent.change(screen.getByPlaceholderText("New line in English"), { target: { value: "Hello" } });
    fireEvent.click(screen.getByLabelText("Adicionar linha"));

    expect(onChange).toHaveBeenCalledWith([{ time: 5, pt: "Olá", en: "Hello" }]);
  });

  it("does not add an empty line", () => {
    const onChange = vi.fn();
    render(<LyricsEditor musicUrl="https://example.com/song.mp3" lyrics={[]} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText("Adicionar linha"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps lines sorted by time when a new one is inserted earlier", () => {
    const onChange = vi.fn();
    const lyrics = [{ time: 10, pt: "Segunda", en: "Second" }];
    render(<LyricsEditor musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);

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
    render(<LyricsEditor musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);

    fireEvent.click(screen.getAllByLabelText("Remover linha")[0]);
    expect(onChange).toHaveBeenCalledWith([{ time: 5, pt: "Mundo", en: "World" }]);
  });

  it("edits an existing line's text", () => {
    const onChange = vi.fn();
    const lyrics = [{ time: 0, pt: "Olá", en: "Hello" }];
    render(<LyricsEditor musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);

    fireEvent.change(screen.getByDisplayValue("Olá"), { target: { value: "Oi" } });
    expect(onChange).toHaveBeenCalledWith([{ time: 0, pt: "Oi", en: "Hello" }]);
  });

  it("captures the audio's current playback time into the draft", () => {
    const onChange = vi.fn();
    render(<LyricsEditor musicUrl="https://example.com/song.mp3" lyrics={[]} onChange={onChange} />);
    const audio = document.querySelector("audio")!;
    Object.defineProperty(audio, "currentTime", { value: 12.3, configurable: true });

    fireEvent.click(screen.getByText("Marcar tempo"));
    expect(screen.getByLabelText("Tempo da nova linha")).toHaveValue("0:12");
  });

  it("does not render the music preview when there is no music configured", () => {
    render(<LyricsEditor musicUrl={undefined} lyrics={[]} onChange={vi.fn()} />);
    expect(document.querySelector("audio")).not.toBeInTheDocument();
  });

  it("re-syncs an existing line to the audio's current playback time", () => {
    const onChange = vi.fn();
    const lyrics = [{ time: 0, pt: "Olá", en: "Hello" }, { time: 5, pt: "Mundo", en: "World" }];
    render(<LyricsEditor musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);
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
    render(<LyricsEditor musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);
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
    render(<LyricsEditor musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);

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
    render(<LyricsEditor musicUrl="https://example.com/song.mp3" lyrics={lyrics} onChange={onChange} />);

    fireEvent.click(screen.getAllByLabelText("Inserir linha aqui")[0]);
    expect(onChange).toHaveBeenCalledWith([
      { time: 5, pt: "", en: "" },
      { time: 10, pt: "Primeira", en: "First" },
    ]);
  });
});
