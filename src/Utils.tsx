
export const isRectsIntersect = (rect1: Polygon, rect2: Polygon) => {
    const [rect1_x1, rect1_y1, rect1_x2, rect1_y2] = rect1.getVertices();
    const [rect2_x1, rect2_y1, rect2_x2, rect2_y2] = rect2.getVertices();
    // If one rectangle is to the left of the other
    if (rect1_x2 < rect2_x1 || rect2_x2 < rect1_x1) {
        return false;
    }
    // If one rectangle is above other
    if (rect1_y2 < rect2_y1 || rect2_y2 < rect1_y1) {
        return false;
    }
    return true;
}

export class Polygon {
    x: number;
    y: number;
    width: number;
    height: number;
    constructor(list: number[]) {
        this.x = list[0];
        this.y = list[1];
        this.width = list[2];
        this.height = list[3];
    }
    getVertices() {
        return [this.x, this.y, this.x + this.width, this.y + this.height];
    }
}

export const minZero = (number: number) => {
    return number >= 0 ? number : 0;
}
