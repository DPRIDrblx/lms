"use client";

import { useMemo, useEffect, useRef } from "react";
import katex from "katex";
import renderMathInElement from "katex/contrib/auto-render";
import "katex/dist/katex.min.css";

interface MathRendererProps {
  htmlContent: string;
  className?: string;
  inline?: boolean;
}

export function renderMathString(text: string): string {
  if (!text) return "";

  // 1. Decode HTML-escaped <svg> blocks if present and unwrap fenced code blocks around SVGs
  let normalized = text
    .replace(/```(?:svg|xml|html)?\s*(<svg[\s\S]*?<\/svg>)\s*```/gi, "$1")
    .replace(/&lt;(svg[\s\S]*?&lt;\/svg)&gt;/gi, (_m, inner) => {
      return (
        "<" +
        inner
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&#39;|&apos;/g, "'")
          .replace(/&amp;/g, "&") +
        ">"
      );
    });

  // 2. Extract and sanitize <svg>...</svg> blocks so KaTeX regexes don't touch SVG attributes
  const svgPlaceholders: string[] = [];
  normalized = normalized.replace(/<svg\b[\s\S]*?<\/svg>/gi, (svgBlock) => {
    const cleanSvg = svgBlock
      .replace(/<script\b[\s\S]*?<\/script>/gi, "")
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
    const token = `__MATH_SVG_PLACEHOLDER_${svgPlaceholders.length}__`;
    svgPlaceholders.push(cleanSvg);
    return token;
  });

  // 3. Replace block math: $$...$$ or \[...\]
  let result = normalized.replace(/(\$\$([\s\S]*?)\$\$|\\\[([\s\S]*?)\\\])/g, (match, p1, p2, p3) => {
    const math = p2 || p3;
    if (!math) return match;
    try {
      return katex.renderToString(math.trim(), {
        displayMode: true,
        throwOnError: false,
        output: "htmlAndMathml",
      });
    } catch (e) {
      return match;
    }
  });

  // 4. Replace inline math: $...$ or \(...\)
  // Be careful with single $: don't match if empty or contains double dollar
  result = result.replace(/(\$([^\$\n]+?)\$|\\\(([\s\S]*?)\\\))/g, (match, p1, p2, p3) => {
    const math = p2 || p3;
    if (!math) return match;
    try {
      return katex.renderToString(math.trim(), {
        displayMode: false,
        throwOnError: false,
        output: "htmlAndMathml",
      });
    } catch (e) {
      return match;
    }
  });

  // 5. Restore sanitized <svg> blocks
  if (svgPlaceholders.length > 0) {
    result = result.replace(/__MATH_SVG_PLACEHOLDER_(\d+)__/g, (_m, idx) => {
      return svgPlaceholders[Number(idx)] ?? "";
    });
  }

  return result;
}

export function MathRenderer({ htmlContent, className = "", inline = false }: MathRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Synchronously compute the KaTeX HTML so React reconciles with rendered HTML,
  // preventing React re-render from wiping out KaTeX modifications on timer ticks!
  const renderedHtml = useMemo(() => {
    return renderMathString(htmlContent || "");
  }, [htmlContent]);

  // Fallback / secondary pass for any deeply nested HTML elements or edge-case delimiters
  useEffect(() => {
    if (containerRef.current) {
      try {
        renderMathInElement(containerRef.current, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false },
            { left: "\\(", right: "\\)", display: false },
            { left: "\\[", right: "\\]", display: true }
          ],
          throwOnError: false,
          errorColor: "#cc0000",
        });
      } catch (err) {
        // Safe fallback
      }
    }
  }, [renderedHtml]);

  if (inline) {
    return (
      <span
        ref={containerRef as any}
        className={`[&_svg]:max-w-full [&_svg]:h-auto [&_svg]:inline-block ${className}`}
        dangerouslySetInnerHTML={{ __html: renderedHtml }}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className={`[&_svg]:max-w-full [&_svg]:h-auto [&_svg]:block [&_svg]:my-3 [&_svg]:mx-auto ${className}`}
      dangerouslySetInnerHTML={{ __html: renderedHtml }}
    />
  );
}
