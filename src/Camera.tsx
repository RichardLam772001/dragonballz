export class Camera {
    ctx: HTMLElement | null;
    x: number;
    y: number;
    width: number;
    height: number;
    constructor(ctx) {
        this.ctx = ctx;
        this.x = 0;
        this.y = 0;
        this.width = 1200
        this.height = 500;
    }
    update(player) {
        // Tracks player
        const [x, y] = player.getDimensions();
        this.x = x - (this.width / 2);
        this.y = y - (this.height / 2);
    }
    drawScene(objects) {
        const cameraPolygon = new Polygon(this.x, this.y, this.width, this.height);
        for (const obj of objects) {
            const [x, y, width, height] = obj.getDimensions();
            const objPolygon = new Polygon(x, y, width, height);
            if (isRectsIntersect(cameraPolygon, objPolygon)) {
                const drawPos = [x - this.x, y - this.y];
                obj.draw(this.ctx, drawPos);
            }
        }
    }
}

class Polygon {
    x: number;
    y: number;
    width: number;
    height: number;
    constructor(x: number, y: number, width: number, height: number) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }
    getVertices() {
        return [this.x, this.y, this.x + this.width, this.y + this.height];
    }
}

// TO DO - Move out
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
