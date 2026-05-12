import { Request, Response } from 'express';
import { db } from '../db';
import { notifications } from '../db/schema';
import { eq, and, desc, sql } from 'drizzle-orm';

export const getNotifications = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user || !user.id) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    
    const userId = user.id;
    
    // Use select().from() for better stability in bundled environments
    const data = await db.select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(50);

    const unreadCountRes = await db.select({ 
      count: sql<number>`count(*)` 
    })
    .from(notifications)
    .where(and(
      eq(notifications.userId, userId),
      eq(notifications.isRead, false)
    ));

    return res.json({
      success: true,
      data,
      unreadCount: Number(unreadCountRes[0]?.count || 0)
    });
  } catch (error: any) {
    console.error('Get notifications error:', error);
    // If table doesn't exist, it will throw. We should return a meaningful error if possible.
    if (error.code === 'ER_NO_SUCH_TABLE' || error.message?.includes("doesn't exist")) {
      return res.status(500).json({ success: false, message: 'Notification table not found. Please run migrations.' });
    }
    return res.status(500).json({ success: false, message: 'Internal server error: ' + error.message });
  }
};

export const markAsRead = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = (req as any).user;
    if (!user || !user.id) return res.status(401).json({ success: false, message: 'Unauthorized' });
    
    const userId = user.id;

    await db.update(notifications)
      .set({ isRead: true })
      .where(and(
        eq(notifications.id, Number(id)),
        eq(notifications.userId, userId)
      ));

    return res.json({ success: true, message: 'Notification marked as read' });
  } catch (error: any) {
    console.error('Mark as read error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const markAllAsRead = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user || !user.id) return res.status(401).json({ success: false, message: 'Unauthorized' });
    
    const userId = user.id;

    await db.update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, userId));

    return res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error: any) {
    console.error('Mark all as read error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Utility function to create a notification
 */
export const createNotification = async (params: {
  userId: number;
  title: string;
  message: string;
  type: string;
  link?: string;
}) => {
  try {
    await db.insert(notifications).values({
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type,
      link: params.link,
    });
    return true;
  } catch (error) {
    console.error('Create notification error:', error);
    return false;
  }
};
