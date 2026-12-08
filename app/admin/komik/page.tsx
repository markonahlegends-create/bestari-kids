"use client";
import ArticleManager from '../kelola/article-manager';
import {usePrivateSession} from '@/lib/use-private-session';
export default function ComicAdmin(){usePrivateSession();return <ArticleManager mode="comic"/>;}
