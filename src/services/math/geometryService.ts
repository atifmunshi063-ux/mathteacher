/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { formatNumberOutput } from './expressionEvaluator';
import { EvaluationResult } from './types';

export class GeometryService {
  /**
   * Coordinate geometry: calculations between points A(x1, y1) and B(x2, y2)
   */
  public static pointCalculations(
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ): EvaluationResult {
    const dx = x2 - x1;
    const dy = y2 - y1;

    // Distance
    const distSq = dx * dx + dy * dy;
    const dist = Math.sqrt(distSq);

    // Midpoint
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;

    // Slope
    const isVertical = Math.abs(dx) < 1e-12;
    const slope = isVertical ? Infinity : dy / dx;

    // Equation of line
    let eqStr = '';
    let eqLatex = '';
    if (isVertical) {
      eqStr = `x = ${x1}`;
      eqLatex = `x = ${x1}`;
    } else {
      const c = y1 - slope * x1;
      const mStr = formatNumberOutput(slope, 3);
      const cStr = formatNumberOutput(Math.abs(c), 3);
      eqStr = `y = ${mStr}x ${c >= 0 ? `+ ${cStr}` : `- ${cStr}`}`;
      eqLatex = `y = ${mStr}x ${c >= 0 ? `+ ${cStr}` : `- ${cStr}`}`;
    }

    const steps = [
      `Points: $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$`,
      `Distance: $d = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2} = \\sqrt{(${dx})^2 + (${dy})^2} = \\sqrt{${distSq}} \\approx ${formatNumberOutput(dist, 4)}$`,
      `Midpoint: $M = \\left(\\frac{x_1 + x_2}{2}, \\frac{y_1 + y_2}{2}\\right) = (${formatNumberOutput(mx, 2)}, ${formatNumberOutput(my, 2)})$`,
      isVertical
        ? `Slope: Undefined (vertical line parallel to y-axis)`
        : `Slope: $m = \\frac{y_2 - y_1}{x_2 - x_1} = \\frac{${dy}}{${dx}} = ${formatNumberOutput(slope, 4)}$`,
      `Line Equation: $${eqLatex}$`,
    ];

    return {
      success: true,
      result: `Distance: ${formatNumberOutput(dist, 3)}, Midpoint: (${formatNumberOutput(mx, 2)}, ${formatNumberOutput(my, 2)}), Slope: ${isVertical ? 'Undefined' : formatNumberOutput(slope, 3)}`,
      numericResult: dist,
      latex: `d = ${formatNumberOutput(dist, 4)},\\quad M = (${formatNumberOutput(mx, 2)}, ${formatNumberOutput(my, 2)}),\\quad m = ${isVertical ? '\\infty' : formatNumberOutput(slope, 3)}`,
      steps,
    };
  }

  /**
   * Section formula: P dividing AB in ratio m:n
   */
  public static sectionFormula(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    m: number,
    n: number
  ): EvaluationResult {
    if (m + n === 0) {
      return { success: false, result: '', error: 'Ratio sum (m + n) cannot be zero.' };
    }
    const px = (m * x2 + n * x1) / (m + n);
    const py = (m * y2 + n * y1) / (m + n);

    return {
      success: true,
      result: `P(${formatNumberOutput(px, 3)}, ${formatNumberOutput(py, 3)})`,
      numericResult: px,
      latex: `P = \\left(\\frac{${m}(${x2}) + ${n}(${x1})}{${m + n}},\\; \\frac{${m}(${y2}) + ${n}(${y1})}{${m + n}}\\right) = (${formatNumberOutput(px, 3)}, ${formatNumberOutput(py, 3)})`,
      steps: [
        `Section formula: $P(x, y) = \\left(\\frac{mx_2 + nx_1}{m+n}, \\frac{my_2 + ny_1}{m+n}\\right)$`,
        `$x = \\frac{${m}(${x2}) + ${n}(${x1})}{${m + n}} = ${formatNumberOutput(px, 4)}$`,
        `$y = \\frac{${m}(${y2}) + ${n}(${y1})}{${m + n}} = ${formatNumberOutput(py, 4)}$`,
      ],
    };
  }

  /**
   * 2D Geometry calculations
   */
  public static calculate2DShape(shape: string, params: Record<string, number>): EvaluationResult {
    let area = 0;
    let perimeter = 0;
    const steps: string[] = [];

    switch (shape) {
      case 'circle': {
        const r = params.r;
        area = Math.PI * r * r;
        perimeter = 2 * Math.PI * r;
        steps.push(`Circle with radius $r = ${r}$`);
        steps.push(`Area: $A = \\pi r^2 = \\pi (${r})^2 \\approx ${formatNumberOutput(area, 4)}$`);
        steps.push(`Circumference: $C = 2\\pi r = 2\\pi (${r}) \\approx ${formatNumberOutput(perimeter, 4)}$`);
        break;
      }
      case 'rectangle': {
        const l = params.l;
        const w = params.w;
        area = l * w;
        perimeter = 2 * (l + w);
        const diag = Math.sqrt(l * l + w * w);
        steps.push(`Rectangle with length $l = ${l}$, width $w = ${w}$`);
        steps.push(`Area: $A = l \\times w = ${l} \\times ${w} = ${area}$`);
        steps.push(`Perimeter: $P = 2(l + w) = 2(${l} + ${w}) = ${perimeter}$`);
        steps.push(`Diagonal: $d = \\sqrt{l^2 + w^2} = ${formatNumberOutput(diag, 4)}$`);
        break;
      }
      case 'triangle': {
        if ('a' in params && 'b' in params && 'c' in params) {
          // Heron's formula
          const { a, b, c } = params;
          if (a + b <= c || a + c <= b || b + c <= a) {
            return { success: false, result: '', error: 'Triangle inequality violated: sum of any 2 sides must exceed the third.' };
          }
          const s = (a + b + c) / 2;
          area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
          perimeter = a + b + c;
          steps.push(`Triangle with sides $a = ${a}, b = ${b}, c = ${c}$`);
          steps.push(`Semi-perimeter: $s = \\frac{a + b + c}{2} = \\frac{${perimeter}}{2} = ${s}$`);
          steps.push(`Heron's Formula: $A = \\sqrt{s(s-a)(s-b)(s-c)} = \\sqrt{${s}(${s - a})(${s - b})(${s - c})} \\approx ${formatNumberOutput(area, 4)}$`);
          steps.push(`Perimeter: $P = a + b + c = ${perimeter}$`);
        } else {
          const { b, h } = params;
          area = 0.5 * b * h;
          steps.push(`Triangle with base $b = ${b}$, height $h = ${h}$`);
          steps.push(`Area: $A = \\frac{1}{2} b h = 0.5 \\times ${b} \\times ${h} = ${area}$`);
        }
        break;
      }
      case 'trapezium': {
        const { a, b, h } = params;
        area = 0.5 * (a + b) * h;
        steps.push(`Trapezium with parallel sides $a = ${a}, b = ${b}$ and height $h = ${h}$`);
        steps.push(`Area: $A = \\frac{a + b}{2} \\times h = \\frac{${a} + ${b}}{2} \\times ${h} = ${area}$`);
        break;
      }
    }

    return {
      success: true,
      result: `Area = ${formatNumberOutput(area, 3)}, Perimeter = ${perimeter ? formatNumberOutput(perimeter, 3) : 'N/A'}`,
      numericResult: area,
      latex: `A = ${formatNumberOutput(area, 4)}${perimeter ? `,\\quad P = ${formatNumberOutput(perimeter, 4)}` : ''}`,
      steps,
    };
  }

  /**
   * 3D Geometry calculations
   */
  public static calculate3DShape(shape: string, params: Record<string, number>): EvaluationResult {
    let volume = 0;
    let surfaceArea = 0;
    const steps: string[] = [];

    switch (shape) {
      case 'sphere': {
        const r = params.r;
        volume = (4 / 3) * Math.PI * Math.pow(r, 3);
        surfaceArea = 4 * Math.PI * r * r;
        steps.push(`Sphere with radius $r = ${r}$`);
        steps.push(`Volume: $V = \\frac{4}{3}\\pi r^3 = \\frac{4}{3}\\pi (${r})^3 \\approx ${formatNumberOutput(volume, 4)}$`);
        steps.push(`Surface Area: $A = 4\\pi r^2 = 4\\pi (${r})^2 \\approx ${formatNumberOutput(surfaceArea, 4)}$`);
        break;
      }
      case 'cylinder': {
        const { r, h } = params;
        volume = Math.PI * r * r * h;
        const csa = 2 * Math.PI * r * h;
        surfaceArea = 2 * Math.PI * r * (r + h);
        steps.push(`Cylinder with radius $r = ${r}$, height $h = ${h}$`);
        steps.push(`Volume: $V = \\pi r^2 h = \\pi (${r})^2 (${h}) \\approx ${formatNumberOutput(volume, 4)}$`);
        steps.push(`Curved Surface Area (CSA): $2\\pi rh \\approx ${formatNumberOutput(csa, 4)}$`);
        steps.push(`Total Surface Area (TSA): $2\\pi r(r + h) \\approx ${formatNumberOutput(surfaceArea, 4)}$`);
        break;
      }
      case 'cone': {
        const { r, h } = params;
        const l = Math.sqrt(r * r + h * h);
        volume = (1 / 3) * Math.PI * r * r * h;
        const csa = Math.PI * r * l;
        surfaceArea = Math.PI * r * (r + l);
        steps.push(`Cone with radius $r = ${r}$, height $h = ${h}$`);
        steps.push(`Slant height: $l = \\sqrt{r^2 + h^2} = \\sqrt{${r * r + h * h}} \\approx ${formatNumberOutput(l, 4)}$`);
        steps.push(`Volume: $V = \\frac{1}{3}\\pi r^2 h \\approx ${formatNumberOutput(volume, 4)}$`);
        steps.push(`Total Surface Area: $A = \\pi r(r + l) \\approx ${formatNumberOutput(surfaceArea, 4)}$`);
        break;
      }
      case 'cuboid': {
        const { l, w, h } = params;
        volume = l * w * h;
        surfaceArea = 2 * (l * w + w * h + h * l);
        steps.push(`Cuboid with length $l = ${l}$, width $w = ${w}$, height $h = ${h}$`);
        steps.push(`Volume: $V = l \\times w \\times h = ${volume}$`);
        steps.push(`Total Surface Area: $A = 2(lw + wh + hl) = ${surfaceArea}$`);
        break;
      }
    }

    return {
      success: true,
      result: `Volume = ${formatNumberOutput(volume, 3)}, Surface Area = ${formatNumberOutput(surfaceArea, 3)}`,
      numericResult: volume,
      latex: `V = ${formatNumberOutput(volume, 4)},\\quad A = ${formatNumberOutput(surfaceArea, 4)}`,
      steps,
    };
  }
}
