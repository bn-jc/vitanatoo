import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import MusicPlayer from "./MusicPlayer";

beforeEach(() => {
  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  HTMLMediaElement.prototype.pause = vi.fn();
});

describe("<MusicPlayer />", () => {
  it("renders a link (not an audio player) for a YouTube url", () => {
    render(<MusicPlayer url="https://youtube.com/watch?v=abc" color="#000" forcePlay={false} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "https://youtube.com/watch?v=abc");
    expect(document.querySelector("audio")).not.toBeInTheDocument();
  });

  it("renders an audio element and play button for a direct audio url", () => {
    render(<MusicPlayer url="https://example.com/song.mp3" color="#000" forcePlay={false} />);
    expect(document.querySelector("audio")).toBeInTheDocument();
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("toggles play/pause when the button is clicked", async () => {
    render(<MusicPlayer url="https://example.com/song.mp3" color="#000" forcePlay={false} />);
    const button = screen.getByRole("button");
    fireEvent.click(button);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    fireEvent.click(button);
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });

  it("attempts autoplay when forcePlay is true", () => {
    render(<MusicPlayer url="https://example.com/song.mp3" color="#000" forcePlay={true} />);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });
});
